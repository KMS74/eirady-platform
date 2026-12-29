import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  type BillingInterval,
  DEFAULT_LOCALE,
  isTrialExtensionEligible,
  NotificationType,
  PlanCode,
  SubscriptionStatus,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  TRIAL_EXTENSION_ELIGIBLE_DAYS,
  type TrialExtensionFeatureKey,
  type TrialExtensionPurchaseIntent,
  type TrialExtensionRequestDto,
  type TrialExtensionRequestStatus,
  type TrialExtensionReviewSummaryDto,
} from '@eirady/shared';
import type { Subscription, TrialExtensionRequest } from '@prisma/client';
import { createHash, randomBytes, randomInt } from 'crypto';
import { PrismaService } from '@/database/prisma.service.js';
import { MailService } from '@/modules/mail/mail.service.js';
import {
  resolveEffectivePlan,
  resolveEffectiveStatus,
  type SubscriptionStateSnapshot,
} from './domain/subscription-state.js';
import type {
  CreateTrialExtensionRequestDto,
  DecideTrialExtensionDto,
} from './dto/trial-extension.dto.js';
import { EntitlementsService } from './entitlements.service.js';

@Injectable()
export class TrialExtensionsService {
  private readonly logger = new Logger(TrialExtensionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlementsService: EntitlementsService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  private hashReviewToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private toSubscriptionSnapshot(sub: Subscription): SubscriptionStateSnapshot {
    return {
      id: sub.id,
      plan: sub.plan as PlanCode,
      interval: (sub.interval as BillingInterval | null) ?? null,
      status: sub.status as SubscriptionStatus,
      trialEndsAt: sub.trialEndsAt,
      currentPeriodStart: sub.currentPeriodStart,
      currentPeriodEnd: sub.currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    };
  }

  private toDto(row: TrialExtensionRequest): TrialExtensionRequestDto {
    return {
      id: row.id,
      referenceCode: row.referenceCode,
      status: row.status as TrialExtensionRequestStatus,
      rating: row.rating,
      favoriteFeatures: (row.favoriteFeatures ??
        []) as TrialExtensionFeatureKey[],
      improvementFeedback: row.improvementFeedback,
      purchaseIntent:
        (row.purchaseIntent as TrialExtensionPurchaseIntent | null) ?? null,
      note: row.note,
      contactPhone: row.contactPhone,
      grantedDays: row.grantedDays,
      grantedTrialEndsAt: row.grantedTrialEndsAt
        ? row.grantedTrialEndsAt.toISOString()
        : null,
      decisionNote: row.decisionNote,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async getLatest(ownerId: string): Promise<TrialExtensionRequestDto | null> {
    const latest = await this.prisma.trialExtensionRequest.findFirst({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return latest ? this.toDto(latest) : null;
  }

  async requestExtension(
    ownerId: string,
    dto: CreateTrialExtensionRequestDto,
  ): Promise<TrialExtensionRequestDto> {
    const ent = await this.entitlementsService.getEntitlements(ownerId);

    if (ent.billingMode !== 'sandbox') {
      throw new ForbiddenException(
        'Trial extension requests are only available during Paymob test mode',
      );
    }

    if (!isTrialExtensionEligible(ent)) {
      throw new ForbiddenException(
        `Trial extension requests are available during the last ${TRIAL_EXTENSION_ELIGIBLE_DAYS} days of your trial or after expiry`,
      );
    }

    const existingPending = await this.prisma.trialExtensionRequest.findFirst({
      where: { ownerId, status: 'PENDING' },
    });
    if (existingPending) {
      throw new ConflictException(
        'You already have a pending trial extension request under review',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: {
        email: true,
        fullName: true,
        phone: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const rawToken = randomBytes(32).toString('hex');
    const reviewTokenHash = this.hashReviewToken(rawToken);
    const reviewTokenExpiresAt = new Date(
      Date.now() + 14 * 24 * 60 * 60 * 1000,
    );
    const referenceCode = `EXT-${new Date().getUTCFullYear()}-${randomInt(100000, 999999)}`;
    const trimmedNote = dto.note?.trim() || null;
    const trimmedImprovement = dto.improvementFeedback.trim();
    const trimmedPhone = dto.contactPhone?.trim() || user.phone || null;
    const uniqueFeatures = Array.from(new Set(dto.favoriteFeatures ?? []));

    const created = await this.prisma.trialExtensionRequest.create({
      data: {
        ownerId,
        referenceCode,
        status: 'PENDING',
        rating: dto.rating,
        favoriteFeatures: uniqueFeatures,
        improvementFeedback: trimmedImprovement,
        purchaseIntent: dto.purchaseIntent,
        note: trimmedNote,
        contactPhone: trimmedPhone,
        activePropertiesAtRequest: ent.usage.properties,
        activeUnitsAtRequest: ent.usage.units,
        reviewTokenHash,
        reviewTokenExpiresAt,
      },
    });

    if (this.mailService) {
      try {
        await this.mailService.sendTrialExtensionFounderNotification({
          referenceCode: created.referenceCode,
          landlordName: user.fullName,
          landlordEmail: user.email,
          contactPhone: trimmedPhone,
          activeProperties: ent.usage.properties,
          activeUnits: ent.usage.units,
          currentPlan: ent.effectivePlan,
          currentStatus: ent.status,
          currentTrialEndsAt: ent.trialEndsAt,
          rating: dto.rating,
          favoriteFeatures: uniqueFeatures,
          improvementFeedback: trimmedImprovement,
          purchaseIntent: dto.purchaseIntent,
          note: trimmedNote,
          rawToken,
        });
      } catch (err) {
        await this.prisma.trialExtensionRequest.delete({
          where: { id: created.id },
        });
        this.logger.error(
          `Failed to send founder trial extension notification for ${created.referenceCode}: ${err instanceof Error ? err.message : String(err)}`,
        );
        throw new BadGatewayException(
          'Could not deliver your request email right now. Please try again shortly.',
        );
      }
    }

    return this.toDto(created);
  }

  async getReview(rawToken: string): Promise<TrialExtensionReviewSummaryDto> {
    const trimmed = rawToken?.trim();
    if (!trimmed) {
      throw new BadRequestException('Review token is required');
    }

    const reviewTokenHash = this.hashReviewToken(trimmed);
    const record = await this.prisma.trialExtensionRequest.findUnique({
      where: { reviewTokenHash },
      include: {
        owner: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            preferredLanguage: true,
            subscription: true,
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Trial extension review link is invalid');
    }

    const now = new Date();
    const sub = record.owner.subscription;
    const subSnap = sub ? this.toSubscriptionSnapshot(sub) : null;
    const currentPlan = subSnap
      ? resolveEffectivePlan(subSnap, now)
      : PlanCode.FREE;
    const currentStatus = subSnap
      ? resolveEffectiveStatus(subSnap, now)
      : SubscriptionStatus.EXPIRED;
    const locale: SupportedLocale = SUPPORTED_LOCALES.includes(
      record.owner.preferredLanguage as SupportedLocale,
    )
      ? (record.owner.preferredLanguage as SupportedLocale)
      : DEFAULT_LOCALE;

    return {
      referenceCode: record.referenceCode,
      status: record.status as TrialExtensionRequestStatus,
      landlordName: record.owner.fullName,
      landlordEmail: record.owner.email,
      contactPhone: record.contactPhone ?? record.owner.phone,
      preferredLanguage: locale,
      activeProperties: record.activePropertiesAtRequest,
      activeUnits: record.activeUnitsAtRequest,
      currentPlan,
      currentStatus,
      currentTrialEndsAt: sub?.trialEndsAt
        ? sub.trialEndsAt.toISOString()
        : null,
      rating: record.rating,
      favoriteFeatures: (record.favoriteFeatures ??
        []) as TrialExtensionFeatureKey[],
      improvementFeedback: record.improvementFeedback,
      purchaseIntent:
        (record.purchaseIntent as TrialExtensionPurchaseIntent | null) ?? null,
      note: record.note,
      grantedDays: record.grantedDays,
      grantedTrialEndsAt: record.grantedTrialEndsAt
        ? record.grantedTrialEndsAt.toISOString()
        : null,
      decisionNote: record.decisionNote,
      reviewedAt: record.reviewedAt ? record.reviewedAt.toISOString() : null,
      createdAt: record.createdAt.toISOString(),
      tokenExpired:
        record.status === 'PENDING' && record.reviewTokenExpiresAt < now,
    };
  }

  async decide(
    dto: DecideTrialExtensionDto,
  ): Promise<TrialExtensionReviewSummaryDto> {
    const reviewTokenHash = this.hashReviewToken(dto.token.trim());
    const record = await this.prisma.trialExtensionRequest.findUnique({
      where: { reviewTokenHash },
      include: {
        owner: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            preferredLanguage: true,
            subscription: true,
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Trial extension review link is invalid');
    }

    const now = new Date();
    if (record.status !== 'PENDING') {
      throw new ConflictException(
        'This trial extension request has already been reviewed',
      );
    }
    if (record.reviewTokenExpiresAt < now) {
      throw new GoneException('This trial extension review link has expired');
    }

    const decisionNote = dto.decisionNote?.trim() || null;
    const isApprove = dto.decision === 'APPROVE';
    const grantedDays = isApprove ? (dto.days ?? 14) : null;

    let grantedTrialEndsAt: Date | null = null;

    await this.prisma.$transaction(async (tx) => {
      if (isApprove && grantedDays) {
        const existingSub =
          record.owner.subscription ??
          (await tx.subscription.create({
            data: {
              ownerId: record.ownerId,
              plan: PlanCode.PRO,
              status: SubscriptionStatus.TRIALING,
              trialEndsAt: now,
            },
          }));

        const baseDate =
          existingSub.trialEndsAt && existingSub.trialEndsAt > now
            ? existingSub.trialEndsAt
            : now;
        grantedTrialEndsAt = new Date(
          baseDate.getTime() + grantedDays * 24 * 60 * 60 * 1000,
        );

        await tx.subscription.update({
          where: { id: existingSub.id },
          data: {
            plan: PlanCode.PRO,
            status: SubscriptionStatus.TRIALING,
            trialEndsAt: grantedTrialEndsAt,
            cancelAtPeriodEnd: false,
          },
        });

        await tx.emailDispatch.deleteMany({
          where: {
            ownerId: record.ownerId,
            kind: {
              in: ['TRIAL_ENDING_3D', 'TRIAL_ENDING_1D', 'TRIAL_ENDED'],
            },
          },
        });
      }

      const updatedCount = await tx.trialExtensionRequest.updateMany({
        where: { id: record.id, status: 'PENDING' },
        data: {
          status: isApprove ? 'APPROVED' : 'DECLINED',
          grantedDays,
          grantedTrialEndsAt,
          decisionNote,
          reviewedAt: now,
        },
      });

      if (updatedCount.count === 0) {
        throw new ConflictException(
          'This trial extension request has already been reviewed',
        );
      }

      const endDateIso = grantedTrialEndsAt
        ? (grantedTrialEndsAt as Date).toISOString().slice(0, 10)
        : null;

      await tx.notification.create({
        data: {
          ownerId: record.ownerId,
          type: isApprove
            ? NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED
            : NotificationType.SUBSCRIPTION_TRIAL_ENDING,
          entityType: 'TRIAL_EXTENSION_REQUEST',
          entityId: record.id,
          titleAr: isApprove
            ? `تمت الموافقة على تمديد فترتك التجريبية (+${grantedDays} يوم)`
            : `تحديث بخصوص طلب تمديد الفترة التجريبية (${record.referenceCode})`,
          titleEn: isApprove
            ? `Trial extension approved (+${grantedDays} days)`
            : `Trial extension request update (${record.referenceCode})`,
          bodyAr: isApprove
            ? `تم تمديد فترتك التجريبية للباقة الاحترافية (Pro) حتى ${endDateIso}.${decisionNote ? ` ملاحظة الفريق: ${decisionNote}` : ''}`
            : `نعتذر عن عدم الموافقة على طلب التمديد حالياً.${decisionNote ? ` ملاحظة الفريق: ${decisionNote}` : ' تبقى جميع بياناتك آمنة على الباقة المجانية.'}`,
          bodyEn: isApprove
            ? `Your Pro free trial has been extended until ${endDateIso}.${decisionNote ? ` Team note: ${decisionNote}` : ''}`
            : `We are unable to approve your trial extension request at this time.${decisionNote ? ` Team note: ${decisionNote}` : ' All your records remain safe on the Free plan.'}`,
        },
      });
    });

    const locale: SupportedLocale = SUPPORTED_LOCALES.includes(
      record.owner.preferredLanguage as SupportedLocale,
    )
      ? (record.owner.preferredLanguage as SupportedLocale)
      : DEFAULT_LOCALE;

    if (this.mailService) {
      try {
        await this.mailService.sendTrialExtensionDecisionEmail({
          to: record.owner.email,
          referenceCode: record.referenceCode,
          landlordName: record.owner.fullName,
          locale,
          approved: isApprove,
          grantedDays,
          grantedTrialEndsAt: grantedTrialEndsAt
            ? (grantedTrialEndsAt as Date).toISOString()
            : null,
          decisionNote,
        });
      } catch (err) {
        this.logger.error(
          `Failed to send trial extension decision email for ${record.referenceCode}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return this.getReview(dto.token);
  }
}
