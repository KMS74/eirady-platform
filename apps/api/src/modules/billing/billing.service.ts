import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BillingErrorCode,
  type BillingInterval,
  type BillingInvoiceDto,
  type BillingInvoiceStatus,
  CHECKOUT_SESSION_TTL_MINUTES,
  type CheckoutSessionResponseDto,
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  GRACE_DAYS,
  isTrialExtensionEligible,
  NotificationType,
  ORDERED_PLANS,
  PlanCode,
  type PlansCatalogResponseDto,
  type SubscriptionDto,
  type SubscriptionLifecycleRunResultDto,
  SubscriptionStatus,
  SUPPORTED_LOCALES,
  type SupportedCurrency,
  type SupportedLocale,
  TRIAL_EXTENSION_ELIGIBLE_DAYS,
  TRIAL_PLAN,
  type TrialExtensionFeatureKey,
  type TrialExtensionPurchaseIntent,
  type TrialExtensionRequestDto,
  type TrialExtensionRequestStatus,
  type TrialExtensionReviewSummaryDto,
} from '@pms/shared';
import {
  AuditAction,
  type BillingInvoice,
  Prisma,
  type Subscription,
  type TrialExtensionRequest,
} from '@prisma/client';
import { createHash, randomBytes, randomInt, randomUUID } from 'crypto';
import type { EnvConfig } from '../../config/env.config';
import { toMoneyString } from '../../common/utils/decimal.utils';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { EmailDispatchService } from '../mail/email-dispatch.service';
import { MailService } from '../mail/mail.service';
import type { LifecycleEmailKind } from '../mail/templates/billing-lifecycle.template';
import {
  computeCheckoutQuote,
  computeGraceEndsAt,
  computeSettledPeriod,
  evaluateDailyLifecycleTransition,
  resolveEffectivePlan,
  resolveEffectiveStatus,
  type SubscriptionStateSnapshot,
} from './domain/subscription-state';
import type { CreateCheckoutDto } from './dto/create-checkout.dto';
import type { MockCompleteCheckoutDto } from './dto/mock-complete.dto';
import type {
  CreateTrialExtensionRequestDto,
  DecideTrialExtensionDto,
} from './dto/trial-extension.dto';
import { EntitlementsService } from './entitlements.service';
import {
  BILLING_PROVIDER_TOKEN,
  type BillingProvider,
} from './providers/billing-provider.interface';
import { MockBillingProvider } from './providers/mock.provider';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PLAN_LABELS_AR: Record<PlanCode, string> = {
  FREE: 'المجانية',
  STARTER: 'الأساسية (Starter)',
  PRO: 'الاحترافية (Pro)',
  BUSINESS: 'الأعمال (Business)',
};

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly entitlementsService: EntitlementsService,
    private readonly auditLogs: AuditLogsService,
    private readonly emailDispatch: EmailDispatchService,
    private readonly mockProvider: MockBillingProvider,
    @Inject(BILLING_PROVIDER_TOKEN)
    private readonly provider: BillingProvider,
    @Optional() private readonly mailService?: MailService,
  ) {}

  getCatalog(): PlansCatalogResponseDto {
    const { billingMode, checkoutEnabled, trialDays } =
      this.entitlementsService.getRuntimeConfig();
    return {
      currency: DEFAULT_CURRENCY,
      trialDays,
      graceDays: GRACE_DAYS,
      trialPlan: TRIAL_PLAN,
      billingMode,
      checkoutEnabled,
      plans: ORDERED_PLANS,
    };
  }

  toSubscriptionSnapshot(sub: Subscription): SubscriptionStateSnapshot {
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

  toSubscriptionDto(sub: Subscription, now = new Date()): SubscriptionDto {
    const snapshot = this.toSubscriptionSnapshot(sub);
    const effectivePlan = resolveEffectivePlan(snapshot, now);
    const effectiveStatus = resolveEffectiveStatus(snapshot, now);
    const graceEndsAt =
      effectiveStatus === SubscriptionStatus.PAST_DUE &&
      snapshot.currentPeriodEnd
        ? computeGraceEndsAt(snapshot.currentPeriodEnd)
        : null;

    return {
      id: sub.id,
      plan: snapshot.plan,
      effectivePlan,
      interval: snapshot.interval,
      status: effectiveStatus,
      trialEndsAt: sub.trialEndsAt ? sub.trialEndsAt.toISOString() : null,
      currentPeriodStart: sub.currentPeriodStart
        ? sub.currentPeriodStart.toISOString()
        : null,
      currentPeriodEnd: sub.currentPeriodEnd
        ? sub.currentPeriodEnd.toISOString()
        : null,
      graceEndsAt: graceEndsAt ? graceEndsAt.toISOString() : null,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      provider: sub.provider,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    };
  }

  toInvoiceDto(
    invoice: BillingInvoice & {
      owner?: {
        fullName: string;
        email: string;
        phone: string | null;
        businessName: string | null;
      } | null;
    },
  ): BillingInvoiceDto {
    return {
      id: invoice.id,
      number: invoice.number,
      plan: invoice.plan as PlanCode,
      interval: invoice.interval as BillingInterval,
      listPrice: toMoneyString(invoice.listPrice),
      creditApplied: toMoneyString(invoice.creditApplied),
      amount: toMoneyString(invoice.amount),
      currency: (invoice.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      status: invoice.status as BillingInvoiceStatus,
      paymentMethodLabel: invoice.paymentMethodLabel,
      providerOrderId: invoice.providerOrderId,
      providerTxnId: invoice.providerTxnId,
      checkoutUrl: invoice.status === 'PENDING' ? invoice.checkoutUrl : null,
      expiresAt: invoice.expiresAt ? invoice.expiresAt.toISOString() : null,
      periodStart: invoice.periodStart
        ? invoice.periodStart.toISOString()
        : null,
      periodEnd: invoice.periodEnd ? invoice.periodEnd.toISOString() : null,
      paidAt: invoice.paidAt ? invoice.paidAt.toISOString() : null,
      createdAt: invoice.createdAt.toISOString(),
      ...(invoice.owner
        ? {
            customerName: invoice.owner.fullName,
            customerEmail: invoice.owner.email,
            customerPhone: invoice.owner.phone,
            customerBusinessName: invoice.owner.businessName,
          }
        : {}),
    };
  }

  private getCheckoutTtlMinutes(): number {
    return (
      this.configService.get('CHECKOUT_SESSION_TTL_MINUTES', { infer: true }) ??
      CHECKOUT_SESSION_TTL_MINUTES
    );
  }

  async expireStalePendingInvoices(
    ownerId?: string,
    now = new Date(),
  ): Promise<number> {
    const ttlMs = this.getCheckoutTtlMinutes() * 60 * 1000;
    const legacyCutoff = new Date(now.getTime() - ttlMs);

    const result = await this.prisma.billingInvoice.updateMany({
      where: {
        status: 'PENDING',
        ...(ownerId ? { ownerId } : {}),
        OR: [
          { expiresAt: { lte: now } },
          { expiresAt: null, createdAt: { lte: legacyCutoff } },
        ],
      },
      data: {
        status: 'EXPIRED',
        checkoutUrl: null,
      },
    });

    return result.count;
  }

  async getSubscription(ownerId: string): Promise<SubscriptionDto> {
    const sub = await this.entitlementsService.ensureSubscriptionRecord(ownerId);
    return this.toSubscriptionDto(sub);
  }

  async listInvoices(ownerId: string): Promise<BillingInvoiceDto[]> {
    await this.expireStalePendingInvoices(ownerId);

    const rows = await this.prisma.billingInvoice.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => this.toInvoiceDto(r));
  }

  async getInvoice(
    ownerId: string,
    invoiceId: string,
  ): Promise<BillingInvoiceDto> {
    await this.expireStalePendingInvoices(ownerId);

    const row = await this.prisma.billingInvoice.findFirst({
      where: { id: invoiceId, ownerId },
      include: {
        owner: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            businessName: true,
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException('Billing invoice not found');
    }
    return this.toInvoiceDto(row);
  }

  async cancelPendingInvoice(
    ownerId: string,
    invoiceId: string,
  ): Promise<BillingInvoiceDto> {
    await this.expireStalePendingInvoices(ownerId);

    const invoice = await this.prisma.billingInvoice.findFirst({
      where: { id: invoiceId, ownerId },
    });
    if (!invoice) {
      throw new NotFoundException('Billing invoice not found');
    }
    if (invoice.status === 'EXPIRED') {
      return this.toInvoiceDto(invoice);
    }
    if (invoice.status !== 'PENDING') {
      throw new ConflictException(
        'Only an active pending checkout invoice can be canceled',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.billingInvoice.update({
        where: { id: invoice.id },
        data: {
          status: 'EXPIRED',
          checkoutUrl: null,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'BILLING_INVOICE',
          entityId: invoice.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            status: invoice.status,
            number: invoice.number,
          },
          afterSnapshot: {
            status: next.status,
            number: next.number,
          },
          reason: 'User canceled pending checkout invoice',
        },
        tx,
      );

      return next;
    });

    return this.toInvoiceDto(updated);
  }

  private generateInvoiceNumber(now: Date): string {
    const year = now.getUTCFullYear();
    const suffix = randomInt(100000, 999999);
    return `EIR-${year}-${suffix}`;
  }

  private isResumablePendingInvoice(
    existing: BillingInvoice,
    plan: PlanCode,
    interval: BillingInterval,
    quotedAmount: string,
    now: Date,
  ): boolean {
    if (existing.status !== 'PENDING' || !existing.checkoutUrl) {
      return false;
    }
    if (existing.provider !== this.provider.name) {
      return false;
    }
    if (existing.expiresAt && existing.expiresAt.getTime() <= now.getTime()) {
      return false;
    }
    return (
      existing.plan === plan &&
      existing.interval === interval &&
      toMoneyString(existing.amount) === quotedAmount
    );
  }

  private buildPendingCheckoutConflict(existing: BillingInvoice): ConflictException {
    return new ConflictException({
      code: BillingErrorCode.PENDING_CHECKOUT_EXISTS,
      message:
        'You already have an active pending payment. Continue the existing checkout or cancel it before starting a new one.',
      pendingInvoice: this.toInvoiceDto(existing),
    });
  }

  async startCheckout(
    ownerId: string,
    dto: CreateCheckoutDto,
  ): Promise<CheckoutSessionResponseDto> {
    const { billingMode, checkoutEnabled } =
      this.entitlementsService.getRuntimeConfig();
    if (billingMode === 'sandbox' && !checkoutEnabled) {
      throw new ForbiddenException(
        'Online subscription checkout is currently paused during Early-Access Beta. Please contact support for a free pilot extension.',
      );
    }

    const now = new Date();
    await this.expireStalePendingInvoices(ownerId, now);

    const [user, sub, existingPending] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: ownerId } }),
      this.entitlementsService.ensureSubscriptionRecord(ownerId, now),
      this.prisma.billingInvoice.findFirst({
        where: { ownerId, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const snapshot = this.toSubscriptionSnapshot(sub);
    let quote;
    try {
      quote = computeCheckoutQuote(snapshot, dto.plan, dto.interval, now);
    } catch (err) {
      throw new BadRequestException(
        err instanceof Error ? err.message : 'Unable to quote checkout',
      );
    }

    const quotedAmountText = quote.amountDue.toFixed(2);

    if (existingPending) {
      if (
        !dto.replacePending &&
        this.isResumablePendingInvoice(
          existingPending,
          quote.plan,
          quote.interval,
          quotedAmountText,
          now,
        ) &&
        existingPending.checkoutUrl
      ) {
        return {
          invoice: this.toInvoiceDto(existingPending),
          checkoutUrl: existingPending.checkoutUrl,
          provider: this.provider.name,
          resumed: true,
        };
      }

      if (!dto.replacePending) {
        throw this.buildPendingCheckoutConflict(existingPending);
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.billingInvoice.update({
          where: { id: existingPending.id },
          data: {
            status: 'EXPIRED',
            checkoutUrl: null,
          },
        });

        await this.auditLogs.record(
          {
            ownerId,
            actorUserId: ownerId,
            entityType: 'BILLING_INVOICE',
            entityId: existingPending.id,
            action: AuditAction.UPDATE,
            beforeSnapshot: {
              status: existingPending.status,
              number: existingPending.number,
              plan: existingPending.plan,
              interval: existingPending.interval,
            },
            afterSnapshot: {
              status: 'EXPIRED',
              number: existingPending.number,
            },
            reason: `Replaced by new checkout for ${quote.plan} (${quote.interval})`,
          },
          tx,
        );
      });
    }

    const ttlMinutes = this.getCheckoutTtlMinutes();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);
    const invoiceNumber = this.generateInvoiceNumber(now);

    let createdInvoice: BillingInvoice;
    try {
      createdInvoice = await this.prisma.billingInvoice.create({
        data: {
          ownerId,
          subscriptionId: sub.id,
          customerName: user.businessName ?? user.fullName,
          customerEmail: user.email,
          number: invoiceNumber,
          plan: quote.plan,
          interval: quote.interval,
          listPrice: new Prisma.Decimal(quote.listPrice.toFixed(2)),
          creditApplied: new Prisma.Decimal(quote.creditApplied.toFixed(2)),
          amount: new Prisma.Decimal(quotedAmountText),
          currency: DEFAULT_CURRENCY,
          status: 'PENDING',
          provider: this.provider.name,
          expiresAt,
          periodStart: quote.periodStart,
          periodEnd: quote.periodEnd,
        },
      });
    } catch (error) {
      // Handle concurrent double-click race hitting partial unique index
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const concurrentPending = await this.prisma.billingInvoice.findFirst({
          where: { ownerId, status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
        });
        if (concurrentPending) {
          if (
            this.isResumablePendingInvoice(
              concurrentPending,
              quote.plan,
              quote.interval,
              quotedAmountText,
              now,
            ) &&
            concurrentPending.checkoutUrl
          ) {
            return {
              invoice: this.toInvoiceDto(concurrentPending),
              checkoutUrl: concurrentPending.checkoutUrl,
              provider: this.provider.name,
              resumed: true,
            };
          }
          throw this.buildPendingCheckoutConflict(concurrentPending);
        }
      }
      throw error;
    }

    const nameParts = user.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] ?? 'Landlord';
    const lastName =
      nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Account';

    const amountCents = Math.round(Number(quotedAmountText) * 100);
    let session;
    try {
      session = await this.provider.createCheckout({
        invoiceId: createdInvoice.id,
        invoiceNumber: createdInvoice.number,
        plan: quote.plan,
        interval: quote.interval,
        amountCents,
        currency: DEFAULT_CURRENCY,
        expirationSeconds: ttlMinutes * 60,
        customer: {
          firstName,
          lastName,
          email: user.email,
          phone: user.phone ?? '+201000000000',
        },
      });
    } catch (error) {
      await this.prisma.billingInvoice
        .update({
          where: { id: createdInvoice.id },
          data: { status: 'FAILED', checkoutUrl: null },
        })
        .catch(() => undefined);
      throw error;
    }

    const updatedInvoice = await this.prisma.$transaction(async (tx) => {
      const inv = await tx.billingInvoice.update({
        where: { id: createdInvoice.id },
        data: {
          providerOrderId: session.providerOrderId,
          checkoutUrl: session.checkoutUrl,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'BILLING_INVOICE',
          entityId: inv.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            number: inv.number,
            plan: inv.plan,
            interval: inv.interval,
            amount: inv.amount.toFixed(2),
            provider: inv.provider,
            providerOrderId: inv.providerOrderId,
            expiresAt: inv.expiresAt?.toISOString() ?? null,
          },
        },
        tx,
      );

      return inv;
    });

    return {
      invoice: this.toInvoiceDto(updatedInvoice),
      checkoutUrl: session.checkoutUrl,
      provider: session.provider,
      resumed: false,
    };
  }

  async cancelSubscription(ownerId: string): Promise<SubscriptionDto> {
    const sub = await this.entitlementsService.ensureSubscriptionRecord(ownerId);
    if (
      sub.status !== SubscriptionStatus.ACTIVE ||
      sub.plan === 'FREE' ||
      sub.cancelAtPeriodEnd
    ) {
      throw new ConflictException(
        'Only an active paid subscription can be scheduled for cancellation',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.subscription.update({
        where: { id: sub.id },
        data: {
          status: SubscriptionStatus.CANCELED,
          cancelAtPeriodEnd: true,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'SUBSCRIPTION',
          entityId: sub.id,
          action: AuditAction.TERMINATE,
          beforeSnapshot: {
            status: sub.status,
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          },
          afterSnapshot: {
            status: next.status,
            cancelAtPeriodEnd: next.cancelAtPeriodEnd,
          },
          reason: 'User scheduled cancellation at period end',
        },
        tx,
      );

      return next;
    });

    return this.toSubscriptionDto(updated);
  }

  async resumeSubscription(ownerId: string): Promise<SubscriptionDto> {
    const now = new Date();
    const sub = await this.entitlementsService.ensureSubscriptionRecord(ownerId);
    if (
      sub.status !== SubscriptionStatus.CANCELED ||
      !sub.currentPeriodEnd ||
      sub.currentPeriodEnd.getTime() <= now.getTime()
    ) {
      throw new ConflictException(
        'Only a canceled subscription within its paid period can be resumed',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.subscription.update({
        where: { id: sub.id },
        data: {
          status: SubscriptionStatus.ACTIVE,
          cancelAtPeriodEnd: false,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'SUBSCRIPTION',
          entityId: sub.id,
          action: AuditAction.ACTIVATE,
          beforeSnapshot: {
            status: sub.status,
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          },
          afterSnapshot: {
            status: next.status,
            cancelAtPeriodEnd: next.cancelAtPeriodEnd,
          },
          reason: 'User resumed subscription before period end',
        },
        tx,
      );

      return next;
    });

    return this.toSubscriptionDto(updated);
  }

  async handleWebhook(input: {
    body: Record<string, unknown>;
    query: Record<string, string | undefined>;
  }): Promise<{ received: true; duplicate?: boolean; status?: string }> {
    const now = new Date();
    const parsed = this.provider.parseWebhook(input);

    if (!parsed.hmacValid) {
      await this.prisma.billingWebhookEvent
        .create({
          data: {
            provider: parsed.provider,
            eventKey: `invalid:${randomUUID()}`,
            payload: input.body as Prisma.InputJsonValue,
            hmacValid: false,
            errorNote: 'Invalid HMAC signature',
          },
        })
        .catch(() => undefined);

      throw new UnauthorizedException('Invalid webhook HMAC signature');
    }

    const existingEvent = await this.prisma.billingWebhookEvent.findUnique({
      where: { eventKey: parsed.eventKey },
    });
    if (existingEvent && existingEvent.processedAt !== null) {
      return { received: true, duplicate: true };
    }

    const webhookEvent = await this.prisma.billingWebhookEvent.upsert({
      where: { eventKey: parsed.eventKey },
      update: {
        payload: input.body as Prisma.InputJsonValue,
        hmacValid: true,
      },
      create: {
        provider: parsed.provider,
        eventKey: parsed.eventKey,
        payload: input.body as Prisma.InputJsonValue,
        hmacValid: true,
      },
    });

    const orLookups: Prisma.BillingInvoiceWhereInput[] = [];
    if (parsed.providerOrderId) {
      orLookups.push({ providerOrderId: parsed.providerOrderId });
    }
    if (parsed.invoiceReference && UUID_REGEX.test(parsed.invoiceReference)) {
      orLookups.push({ id: parsed.invoiceReference });
    }

    const invoice =
      orLookups.length > 0
        ? await this.prisma.billingInvoice.findFirst({
            where: { OR: orLookups },
          })
        : null;

    if (!invoice) {
      await this.prisma.billingWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { errorNote: 'Matching billing invoice not found' },
      });
      throw new NotFoundException('Billing invoice not found');
    }

    if (invoice.status === 'PAID') {
      await this.prisma.billingWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { processedAt: now },
      });
      return { received: true, duplicate: true };
    }

    const expectedCents = Math.round(Number(invoice.amount.toFixed(2)) * 100);
    if (
      parsed.amountCents !== expectedCents ||
      parsed.currency.toUpperCase() !== invoice.currency.toUpperCase()
    ) {
      await this.prisma.billingWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: {
          errorNote: `Amount or currency mismatch: got ${parsed.amountCents} ${parsed.currency}, expected ${expectedCents} ${invoice.currency}`,
        },
      });
      throw new BadRequestException(
        'Webhook amount or currency does not match invoice',
      );
    }

    if (parsed.pending) {
      await this.prisma.billingWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { processedAt: now },
      });
      return { received: true, status: 'PENDING' };
    }

    if (!parsed.success) {
      if (invoice.status === 'EXPIRED') {
        await this.prisma.billingWebhookEvent.update({
          where: { id: webhookEvent.id },
          data: { processedAt: now },
        });
        return { received: true, status: 'EXPIRED' };
      }

      await this.prisma.$transaction([
        this.prisma.billingInvoice.update({
          where: { id: invoice.id },
          data: {
            status: 'FAILED',
            checkoutUrl: null,
            ...(parsed.providerTxnId
              ? { providerTxnId: parsed.providerTxnId }
              : {}),
            ...(parsed.paymentMethodLabel
              ? { paymentMethodLabel: parsed.paymentMethodLabel }
              : {}),
          },
        }),
        this.prisma.billingWebhookEvent.update({
          where: { id: webhookEvent.id },
          data: { processedAt: now },
        }),
      ]);
      return { received: true, status: 'FAILED' };
    }

    const wasLateSettlementAfterExpiry = invoice.status === 'EXPIRED';
    let settledNow = false;

    await this.prisma.$transaction(async (tx) => {
      // Guard against concurrent double-settlement of the same invoice
      const claimed = await tx.billingInvoice.updateMany({
        where: { id: invoice.id, status: { not: 'PAID' } },
        data: {
          status: 'PAID',
          paidAt: now,
          checkoutUrl: null,
          ...(parsed.providerTxnId
            ? { providerTxnId: parsed.providerTxnId }
            : {}),
          ...(parsed.paymentMethodLabel
            ? { paymentMethodLabel: parsed.paymentMethodLabel }
            : {}),
        },
      });

      if (claimed.count === 0) {
        await tx.billingWebhookEvent.update({
          where: { id: webhookEvent.id },
          data: { processedAt: now },
        });
        return;
      }

      settledNow = true;

      const sub = invoice.subscriptionId
        ? await tx.subscription.findUnique({
            where: { id: invoice.subscriptionId },
          })
        : null;

      const snapshot = sub ? this.toSubscriptionSnapshot(sub) : null;
      const { periodStart, periodEnd } = computeSettledPeriod(
        snapshot,
        invoice.plan as PlanCode,
        invoice.interval as BillingInterval,
        now,
      );

      await tx.billingInvoice.update({
        where: { id: invoice.id },
        data: {
          periodStart,
          periodEnd,
        },
      });

      if (!invoice.ownerId || !invoice.subscriptionId) {
        await tx.billingWebhookEvent.update({
          where: { id: webhookEvent.id },
          data: {
            processedAt: now,
            errorNote: 'Invoice belongs to a deleted account',
          },
        });
        return;
      }

      const invoiceOwnerId = invoice.ownerId;
      const invoiceSubscriptionId = invoice.subscriptionId;

      // Late-webhook safety: expire any newer PENDING checkout so the owner cannot pay twice
      await tx.billingInvoice.updateMany({
        where: {
          ownerId: invoiceOwnerId,
          status: 'PENDING',
          id: { not: invoice.id },
        },
        data: {
          status: 'EXPIRED',
          checkoutUrl: null,
        },
      });

      await tx.subscription.update({
        where: { id: invoiceSubscriptionId },
        data: {
          plan: invoice.plan,
          interval: invoice.interval,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
          provider: parsed.provider,
        },
      });

      const planCode = invoice.plan as PlanCode;
      const amountText = invoice.amount.toFixed(2);
      const periodEndIso = periodEnd.toISOString().slice(0, 10);

      await tx.notification.create({
        data: {
          ownerId: invoiceOwnerId,
          type: NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED,
          entityType: 'BILLING_INVOICE',
          entityId: invoice.id,
          titleAr: `تم تفعيل باقة ${PLAN_LABELS_AR[planCode]} بنجاح`,
          titleEn: `${planCode} plan activated`,
          bodyAr: `تم استلام مبلغ ${amountText} ج.م للفاتورة رقم ${invoice.number}. اشتراكك نشط حتى ${periodEndIso}.`,
          bodyEn: `Payment of ${amountText} EGP received for invoice ${invoice.number}. Your subscription is active until ${periodEndIso}.`,
        },
      });

      await this.auditLogs.record(
        {
          ownerId: invoiceOwnerId,
          actorUserId: null,
          entityType: 'SUBSCRIPTION',
          entityId: invoiceSubscriptionId,
          action: AuditAction.ACTIVATE,
          beforeSnapshot: sub
            ? {
                plan: sub.plan,
                status: sub.status,
                currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
              }
            : undefined,
          afterSnapshot: {
            plan: invoice.plan,
            interval: invoice.interval,
            status: 'ACTIVE',
            invoiceNumber: invoice.number,
            amount: amountText,
            periodStart: periodStart.toISOString(),
            periodEnd: periodEnd.toISOString(),
            lateSettlementAfterExpiry: wasLateSettlementAfterExpiry,
          },
          reason: wasLateSettlementAfterExpiry
            ? `Late payment settled expired invoice ${invoice.number} via ${parsed.provider}`
            : `Settled invoice ${invoice.number} via ${parsed.provider}`,
        },
        tx,
      );

      await tx.billingWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { processedAt: now },
      });
    });

    if (!settledNow) {
      return { received: true, duplicate: true };
    }

    const owner = invoice.ownerId
      ? await this.prisma.user.findUnique({
          where: { id: invoice.ownerId },
          select: { email: true, fullName: true, preferredLanguage: true },
        })
      : null;
    if (owner && invoice.ownerId) {
      const updatedInv = await this.prisma.billingInvoice.findUnique({
        where: { id: invoice.id },
        select: { periodEnd: true },
      });
      await this.emailDispatch
        .dispatchLifecycleEmailOnce({
          ownerId: invoice.ownerId,
          to: owner.email,
          fullName: owner.fullName,
          locale: this.resolveLocale(owner.preferredLanguage),
          kind: 'PAYMENT_RECEIPT',
          dedupeKey: `invoice:${invoice.id}`,
          plan: invoice.plan as PlanCode,
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
          amountEgp: invoice.amount.toFixed(2),
          periodEndDate: updatedInv?.periodEnd?.toISOString().slice(0, 10),
        })
        .catch((err) => {
          this.logger.warn(
            `Payment receipt email dispatch failed for invoice ${invoice.id}: ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        });
    }

    return { received: true, status: 'PAID' };
  }

  private assertNonProductionDevAllowed(): void {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    if (nodeEnv === 'production') {
      throw new ForbiddenException(
        'Dev billing simulation is disabled in production',
      );
    }
  }

  private assertMockModeAllowed(): void {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    if (nodeEnv === 'production' || this.provider.name !== 'mock') {
      throw new ForbiddenException(
        'Mock billing simulation is disabled outside local/test mock mode',
      );
    }
  }

  async completeMockCheckout(
    ownerId: string,
    dto: MockCompleteCheckoutDto,
  ): Promise<{ subscription: SubscriptionDto; invoice: BillingInvoiceDto }> {
    this.assertMockModeAllowed();

    const invoice = await this.prisma.billingInvoice.findFirst({
      where: { id: dto.invoiceId, ownerId },
    });
    if (!invoice) {
      throw new NotFoundException('Billing invoice not found');
    }

    const amountCents = Math.round(Number(invoice.amount.toFixed(2)) * 100);
    const signed = this.mockProvider.buildSignedMockWebhook({
      invoiceId: invoice.id,
      providerOrderId: invoice.providerOrderId ?? `MOCK-ORD-${invoice.number}`,
      amountCents,
      currency: invoice.currency,
      success: dto.success ?? true,
      methodType: dto.methodType ?? 'card',
    });

    await this.handleWebhook({
      body: signed.body,
      query: { hmac: signed.hmac },
    });

    const [subscription, updatedInvoice] = await Promise.all([
      this.getSubscription(ownerId),
      this.getInvoice(ownerId, invoice.id),
    ]);

    return { subscription, invoice: updatedInvoice };
  }

  async simulateExpiryForDev(ownerId: string): Promise<SubscriptionDto> {
    this.assertNonProductionDevAllowed();

    const sub = await this.entitlementsService.ensureSubscriptionRecord(ownerId);
    const pastDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: SubscriptionStatus.EXPIRED,
        trialEndsAt: pastDate,
        currentPeriodEnd: pastDate,
        cancelAtPeriodEnd: false,
      },
    });
    return this.toSubscriptionDto(updated);
  }

  private hashReviewToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private toTrialExtensionRequestDto(
    row: TrialExtensionRequest,
  ): TrialExtensionRequestDto {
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

  async getLatestTrialExtensionRequest(
    ownerId: string,
  ): Promise<TrialExtensionRequestDto | null> {
    const latest = await this.prisma.trialExtensionRequest.findFirst({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return latest ? this.toTrialExtensionRequestDto(latest) : null;
  }

  async requestTrialExtension(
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

    return this.toTrialExtensionRequestDto(created);
  }

  async getTrialExtensionReview(
    rawToken: string,
  ): Promise<TrialExtensionReviewSummaryDto> {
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

  async decideTrialExtension(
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

    return this.getTrialExtensionReview(dto.token);
  }

  async runDailyLifecycle(
    now = new Date(),
  ): Promise<SubscriptionLifecycleRunResultDto> {
    await this.expireStalePendingInvoices(undefined, now);

    const candidates = await this.prisma.subscription.findMany({
      where: {
        status: {
          in: [
            SubscriptionStatus.TRIALING,
            SubscriptionStatus.ACTIVE,
            SubscriptionStatus.PAST_DUE,
            SubscriptionStatus.CANCELED,
          ],
        },
      },
      include: {
        owner: {
          select: {
            email: true,
            fullName: true,
            preferredLanguage: true,
          },
        },
      },
    });

    let expiredTrialsCount = 0;
    let movedToPastDueCount = 0;
    let expiredGraceCount = 0;
    let expiredCanceledCount = 0;
    let notificationsCreated = 0;

    for (const sub of candidates) {
      try {
        const snapshot = this.toSubscriptionSnapshot(sub);
        const decision = evaluateDailyLifecycleTransition(snapshot, now);

        if (!decision.nextStatus && !decision.notification) {
          continue;
        }

        await this.prisma.$transaction(async (tx) => {
          if (decision.nextStatus) {
            await tx.subscription.update({
              where: { id: sub.id },
              data: {
                status: decision.nextStatus,
                ...(decision.nextCancelAtPeriodEnd !== undefined
                  ? { cancelAtPeriodEnd: decision.nextCancelAtPeriodEnd }
                  : {}),
              },
            });

            if (
              sub.status === SubscriptionStatus.TRIALING &&
              decision.nextStatus === SubscriptionStatus.EXPIRED
            ) {
              expiredTrialsCount += 1;
            } else if (decision.nextStatus === SubscriptionStatus.PAST_DUE) {
              movedToPastDueCount += 1;
            } else if (
              sub.status === SubscriptionStatus.CANCELED &&
              decision.nextStatus === SubscriptionStatus.EXPIRED
            ) {
              expiredCanceledCount += 1;
            } else if (decision.nextStatus === SubscriptionStatus.EXPIRED) {
              expiredGraceCount += 1;
            }
          }

          if (decision.notification) {
            const cycleFloor =
              sub.currentPeriodStart ?? sub.createdAt;
            const duplicate = await tx.notification.findFirst({
              where: {
                ownerId: sub.ownerId,
                entityType: 'SUBSCRIPTION',
                entityId: sub.id,
                type: decision.notification.type,
                titleEn: decision.notification.titleEn,
                createdAt: { gte: cycleFloor },
              },
              select: { id: true },
            });

            if (!duplicate) {
              await tx.notification.create({
                data: {
                  ownerId: sub.ownerId,
                  type: decision.notification.type,
                  entityType: 'SUBSCRIPTION',
                  entityId: sub.id,
                  titleAr: decision.notification.titleAr,
                  titleEn: decision.notification.titleEn,
                  bodyAr: decision.notification.bodyAr,
                  bodyEn: decision.notification.bodyEn,
                },
              });
              notificationsCreated += 1;
            }
          }
        });

        if (decision.notification) {
          const emailKind = this.mapNotificationToEmailKind(
            decision.notification.type,
            decision.notification.dedupeKey,
          );
          if (emailKind) {
            const periodEndDate = (
              sub.currentPeriodEnd ?? sub.trialEndsAt
            )
              ?.toISOString()
              .slice(0, 10);
            await this.emailDispatch
              .dispatchLifecycleEmailOnce({
                ownerId: sub.ownerId,
                to: sub.owner.email,
                fullName: sub.owner.fullName,
                locale: this.resolveLocale(sub.owner.preferredLanguage),
                kind: emailKind,
                dedupeKey: `${sub.id}:${decision.notification.dedupeKey}`,
                plan: sub.plan as PlanCode,
                periodEndDate,
                graceDays: GRACE_DAYS,
              })
              .catch((err) => {
                this.logger.warn(
                  `Lifecycle email dispatch failed (${emailKind}) for ${sub.id}: ${
                    err instanceof Error ? err.message : String(err)
                  }`,
                );
              });
          }
        }
      } catch (err) {
        this.logger.error(
          `Failed processing subscription lifecycle for ${sub.id}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    return {
      processedCount: candidates.length,
      expiredTrialsCount,
      movedToPastDueCount,
      expiredGraceCount,
      expiredCanceledCount,
      notificationsCreated,
    };
  }

  private resolveLocale(value: string): SupportedLocale {
    return SUPPORTED_LOCALES.includes(value as SupportedLocale)
      ? (value as SupportedLocale)
      : DEFAULT_LOCALE;
  }

  private mapNotificationToEmailKind(
    type: NotificationType,
    dedupeKey: string,
  ): LifecycleEmailKind | null {
    switch (type) {
      case NotificationType.SUBSCRIPTION_TRIAL_ENDING:
        return dedupeKey.startsWith('trial-ending-1d:')
          ? 'TRIAL_ENDING_1D'
          : 'TRIAL_ENDING_3D';
      case NotificationType.SUBSCRIPTION_TRIAL_EXPIRED:
        return 'TRIAL_ENDED';
      case NotificationType.SUBSCRIPTION_RENEWAL_DUE:
        if (dedupeKey.startsWith('sub-renewal-1d:')) return 'RENEWAL_1D';
        if (dedupeKey.startsWith('sub-renewal-3d:')) return 'RENEWAL_3D';
        return 'RENEWAL_7D';
      case NotificationType.SUBSCRIPTION_PAST_DUE:
        return 'GRACE_STARTED';
      case NotificationType.SUBSCRIPTION_EXPIRED:
        return 'DOWNGRADED_TO_FREE';
      default:
        return null;
    }
  }
}
