import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  DEFAULT_LOCALE,
  type OnboardingStatusDto,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  type UserProfileDto,
} from '@eirady/shared';
import {
  AuditAction,
  LeaseStatus,
  PropertyStatus,
  TransactionStatus,
  UnitAdministrativeStatus,
  type User,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { MailService } from '@/modules/mail/mail.service.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { deriveOnboardingStatus } from './onboarding.helper.js';

export interface ChangePasswordOptions {
  currentRefreshToken?: string;
  ipAddress?: string;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mailService: MailService,
  ) {}

  toProfileDto(user: User): UserProfileDto {
    const locale: SupportedLocale = SUPPORTED_LOCALES.includes(
      user.preferredLanguage as SupportedLocale,
    )
      ? (user.preferredLanguage as SupportedLocale)
      : 'ar';

    return {
      id: user.id,
      email: user.email,
      emailVerifiedAt: user.emailVerifiedAt
        ? user.emailVerifiedAt.toISOString()
        : null,
      fullName: user.fullName,
      businessName: user.businessName,
      phone: user.phone,
      preferredLanguage: locale,
      timezone: user.timezone,
      deletionScheduledAt: user.deletionScheduledAt
        ? user.deletionScheduledAt.toISOString()
        : null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  async findByIdOrThrow(userId: string): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException('User account not found');
    }
    return this.toProfileDto(user);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserProfileDto> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!existing) {
      throw new NotFoundException('User account not found');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined
          ? { fullName: dto.fullName.trim() }
          : {}),
        ...(dto.businessName !== undefined
          ? {
              businessName:
                dto.businessName && dto.businessName.trim().length > 0
                  ? dto.businessName.trim()
                  : null,
            }
          : {}),
        ...(dto.phone !== undefined
          ? {
              phone:
                dto.phone && dto.phone.trim().length > 0
                  ? dto.phone.trim()
                  : null,
            }
          : {}),
        ...(dto.preferredLanguage !== undefined
          ? { preferredLanguage: dto.preferredLanguage }
          : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
      },
    });

    return this.toProfileDto(updated);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    options: ChangePasswordOptions = {},
  ): Promise<void> {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must differ from current password',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const isValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    const currentTokenHash = options.currentRefreshToken
      ? createHash('sha256').update(options.currentRefreshToken).digest('hex')
      : null;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });

      await tx.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...(currentTokenHash ? { tokenHash: { not: currentTokenHash } } : {}),
        },
        data: { revokedAt: new Date() },
      });

      await this.auditLogsService.record(
        {
          ownerId: userId,
          actorUserId: userId,
          entityType: 'USER',
          entityId: userId,
          action: AuditAction.UPDATE,
          reason: 'PASSWORD_CHANGE',
          ipAddress: options.ipAddress?.slice(0, 64) ?? null,
        },
        tx,
      );
    });

    const locale: SupportedLocale = SUPPORTED_LOCALES.includes(
      user.preferredLanguage as SupportedLocale,
    )
      ? (user.preferredLanguage as SupportedLocale)
      : DEFAULT_LOCALE;

    try {
      await this.mailService.sendPasswordChangedEmail({
        to: user.email,
        fullName: user.fullName,
        locale,
        viaReset: false,
      });
    } catch (error) {
      this.logger.warn(
        `Password changed notice failed for ${user.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async getOnboardingStatus(userId: string): Promise<OnboardingStatusDto> {
    const [
      user,
      propertyCount,
      unitCount,
      tenantCount,
      activeLeaseCount,
      postedPaymentCount,
    ] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          emailVerifiedAt: true,
          businessName: true,
          onboardingDismissedAt: true,
        },
      }),
      this.prisma.property.count({
        where: {
          ownerId: userId,
          status: { not: PropertyStatus.ARCHIVED },
        },
      }),
      this.prisma.unit.count({
        where: {
          ownerId: userId,
          administrativeStatus: { not: UnitAdministrativeStatus.ARCHIVED },
          property: { status: { not: PropertyStatus.ARCHIVED } },
        },
      }),
      this.prisma.tenant.count({ where: { ownerId: userId } }),
      this.prisma.lease.count({
        where: { ownerId: userId, status: LeaseStatus.ACTIVE },
      }),
      this.prisma.payment.count({
        where: { ownerId: userId, status: TransactionStatus.POSTED },
      }),
    ]);

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    return deriveOnboardingStatus({
      emailVerified: user.emailVerifiedAt !== null,
      propertyCount,
      unitCount,
      tenantCount,
      activeLeaseCount,
      postedPaymentCount,
      hasBusinessName:
        Boolean(user.businessName && user.businessName.trim().length > 0),
      onboardingDismissedAt: user.onboardingDismissedAt,
    });
  }

  async dismissOnboarding(userId: string): Promise<OnboardingStatusDto> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, onboardingDismissedAt: true },
    });
    if (!existing) {
      throw new NotFoundException('User account not found');
    }

    if (!existing.onboardingDismissedAt) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { onboardingDismissedAt: new Date() },
      });
    }

    return this.getOnboardingStatus(userId);
  }
}
