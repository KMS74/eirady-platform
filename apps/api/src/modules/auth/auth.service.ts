import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  AuthErrorCode,
  DEFAULT_LOCALE,
  DEFAULT_TIMEZONE,
  type ForgotPasswordResponseDto,
  type RegisterResponseDto,
  type ResendVerificationResponseDto,
  type ResetPasswordResponseDto,
  SubscriptionStatus,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  TRIAL_DAYS,
  TRIAL_PLAN,
  type UserProfileDto,
} from "@eirady/shared";
import { AuditAction, type User } from "@prisma/client";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "crypto";
import type { EnvConfig } from "@/config/env.config.js";
import { PrismaService } from "@/database/prisma.service.js";
import { AuditLogsService } from "@/modules/audit-logs/audit-logs.service.js";
import { MailService } from "@/modules/mail/mail.service.js";
import { UsersService } from "@/modules/users/users.service.js";
import type { ForgotPasswordDto } from "./dto/forgot-password.dto.js";
import type { LoginDto } from "./dto/login.dto.js";
import type { RegisterDto } from "./dto/register.dto.js";
import type { ResendVerificationDto } from "./dto/resend-verification.dto.js";
import type { ResetPasswordDto } from "./dto/reset-password.dto.js";
import type { VerifyEmailDto } from "./dto/verify-email.dto.js";
import type { JwtAccessPayload } from "./guards/jwt-auth.guard.js";

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface AuthSessionResult {
  user: UserProfileDto;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private getTrialDays(): number {
    return (
      this.configService.get("TRIAL_DAYS_OVERRIDE", { infer: true }) ??
      TRIAL_DAYS
    );
  }

  hashRefreshToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  hashVerificationToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  hashPasswordResetToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  async register(dto: RegisterDto): Promise<RegisterResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing && existing.emailVerifiedAt !== null) {
      throw new ConflictException("An account with this email already exists");
    }

    const now = new Date();
    const ttlSeconds = this.configService.get(
      "EMAIL_VERIFICATION_TTL_SECONDS",
      { infer: true },
    );
    const cooldownSeconds = this.configService.get(
      "EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS",
      { infer: true },
    );
    const verificationExpiresAt = new Date(now.getTime() + ttlSeconds * 1000);
    const normalizedPhone =
      dto.phone && dto.phone.trim().length > 0 ? dto.phone.trim() : null;
    const preferredLanguage = dto.preferredLanguage ?? DEFAULT_LOCALE;

    if (existing) {
      const latestToken = await this.prisma.emailVerificationToken.findFirst({
        where: { userId: existing.id },
        orderBy: { createdAt: "desc" },
      });

      const withinCooldown =
        latestToken !== null &&
        now.getTime() - latestToken.createdAt.getTime() <
          cooldownSeconds * 1000;

      // Security (C1): Never overwrite passwordHash or profile fields while an
      // active verification link is still within cooldown and unrevoked.
      if (withinCooldown) {
        return {
          user: this.usersService.toProfileDto(existing),
          verificationRequired: true,
          verificationExpiresAt: (
            latestToken?.expiresAt ?? verificationExpiresAt
          ).toISOString(),
          resendCooldownSeconds: cooldownSeconds,
        };
      }

      const passwordHash = await argon2.hash(dto.password, {
        type: argon2.argon2id,
      });
      const rawTokenToSend = this.generateOpaqueVerificationToken();
      const tokenHashToSend = this.hashVerificationToken(rawTokenToSend);

      const updatedUser = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: existing.id },
          data: {
            fullName: dto.fullName.trim(),
            phone: normalizedPhone,
            preferredLanguage,
            passwordHash,
          },
        });

        await tx.emailVerificationToken.updateMany({
          where: {
            userId: existing.id,
            usedAt: null,
            revokedAt: null,
          },
          data: { revokedAt: now },
        });

        await tx.emailVerificationToken.create({
          data: {
            userId: existing.id,
            email: normalizedEmail,
            tokenHash: tokenHashToSend,
            expiresAt: verificationExpiresAt,
          },
        });

        return user;
      });

      await this.sendVerificationEmailOrCleanup(
        {
          to: updatedUser.email,
          fullName: updatedUser.fullName,
          locale: this.resolveLocale(updatedUser.preferredLanguage),
          rawToken: rawTokenToSend,
          expiresInSeconds: ttlSeconds,
        },
        tokenHashToSend,
      );

      return {
        user: this.usersService.toProfileDto(updatedUser),
        verificationRequired: true,
        verificationExpiresAt: verificationExpiresAt.toISOString(),
        resendCooldownSeconds: cooldownSeconds,
      };
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const trialDays = this.getTrialDays();
    const trialEndsAt = new Date(
      now.getTime() + trialDays * 24 * 60 * 60 * 1000,
    );
    const rawToken = this.generateOpaqueVerificationToken();
    const tokenHash = this.hashVerificationToken(rawToken);

    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          emailVerifiedAt: null,
          passwordHash,
          fullName: dto.fullName.trim(),
          phone: normalizedPhone,
          preferredLanguage,
          timezone: DEFAULT_TIMEZONE,
          subscription: {
            create: {
              plan: TRIAL_PLAN,
              status: SubscriptionStatus.TRIALING,
              trialEndsAt,
            },
          },
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          email: normalizedEmail,
          tokenHash,
          expiresAt: verificationExpiresAt,
        },
      });

      return user;
    });

    await this.sendVerificationEmailOrCleanup(
      {
        to: createdUser.email,
        fullName: createdUser.fullName,
        locale: this.resolveLocale(createdUser.preferredLanguage),
        rawToken,
        expiresInSeconds: ttlSeconds,
      },
      tokenHash,
    );

    return {
      user: this.usersService.toProfileDto(createdUser),
      verificationRequired: true,
      verificationExpiresAt: verificationExpiresAt.toISOString(),
      resendCooldownSeconds: cooldownSeconds,
    };
  }

  async login(
    dto: LoginDto,
    meta: SessionMeta = {},
  ): Promise<AuthSessionResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (user.emailVerifiedAt === null) {
      throw new ForbiddenException({
        error: "Forbidden",
        code: AuthErrorCode.EMAIL_NOT_VERIFIED,
        message: "Please verify your email address before signing in",
      });
    }

    return this.issueSession(user, meta);
  }

  async verifyEmail(
    dto: VerifyEmailDto,
    meta: SessionMeta = {},
  ): Promise<AuthSessionResult> {
    const rawToken = dto.token.trim();
    if (rawToken.length === 0) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.VERIFICATION_TOKEN_INVALID,
        message: "Verification link is invalid or has been replaced",
      });
    }

    const tokenHash = this.hashVerificationToken(rawToken);
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            subscription: true,
          },
        },
      },
    });

    if (
      !record ||
      record.revokedAt !== null ||
      record.email !== record.user.email
    ) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.VERIFICATION_TOKEN_INVALID,
        message: "Verification link is invalid or has been replaced",
      });
    }

    if (record.usedAt !== null) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.VERIFICATION_TOKEN_ALREADY_USED,
        message: "This verification link has already been used",
      });
    }

    const now = new Date();
    if (record.expiresAt.getTime() <= now.getTime()) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.VERIFICATION_TOKEN_EXPIRED,
        message: "Verification link has expired. Please request a new one",
      });
    }

    const wasUnverified = record.user.emailVerifiedAt === null;

    const verifiedUser = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.emailVerificationToken.updateMany({
        where: {
          id: record.id,
          usedAt: null,
          revokedAt: null,
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        throw new BadRequestException({
          error: "Bad Request",
          code: AuthErrorCode.VERIFICATION_TOKEN_ALREADY_USED,
          message: "This verification link has already been used",
        });
      }

      await tx.emailVerificationToken.updateMany({
        where: {
          userId: record.userId,
          id: { not: record.id },
          usedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      const user = await tx.user.update({
        where: { id: record.userId },
        data: {
          emailVerifiedAt: record.user.emailVerifiedAt ?? now,
        },
      });

      const trialDays = this.getTrialDays();
      if (
        wasUnverified &&
        record.user.subscription?.status === SubscriptionStatus.TRIALING
      ) {
        await tx.subscription.update({
          where: { id: record.user.subscription.id },
          data: {
            trialEndsAt: new Date(
              now.getTime() + trialDays * 24 * 60 * 60 * 1000,
            ),
          },
        });
      }

      return user;
    });

    if (wasUnverified) {
      try {
        await this.mailService.sendWelcomeEmail({
          to: verifiedUser.email,
          fullName: verifiedUser.fullName,
          locale: this.resolveLocale(verifiedUser.preferredLanguage),
          trialDays: this.getTrialDays(),
        });
      } catch (error) {
        this.logger.warn(
          `Welcome email delivery failed for ${verifiedUser.email}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return this.issueSession(verifiedUser, meta);
  }

  async resendVerification(
    dto: ResendVerificationDto,
  ): Promise<ResendVerificationResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const cooldownSeconds = this.configService.get(
      "EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS",
      { infer: true },
    );
    const ttlSeconds = this.configService.get(
      "EMAIL_VERIFICATION_TTL_SECONDS",
      { infer: true },
    );

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || user.emailVerifiedAt !== null) {
      return {
        accepted: true,
        resendCooldownSeconds: cooldownSeconds,
      };
    }

    const now = new Date();
    const latestToken = await this.prisma.emailVerificationToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    if (
      latestToken &&
      now.getTime() - latestToken.createdAt.getTime() < cooldownSeconds * 1000
    ) {
      return {
        accepted: true,
        resendCooldownSeconds: cooldownSeconds,
      };
    }

    const rawToken = this.generateOpaqueVerificationToken();
    const tokenHash = this.hashVerificationToken(rawToken);
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          email: user.email,
          tokenHash,
          expiresAt,
        },
      });
    });

    await this.sendVerificationEmailOrCleanup(
      {
        to: user.email,
        fullName: user.fullName,
        locale: this.resolveLocale(user.preferredLanguage),
        rawToken,
        expiresInSeconds: ttlSeconds,
      },
      tokenHash,
    );

    return {
      accepted: true,
      resendCooldownSeconds: cooldownSeconds,
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: SessionMeta = {},
  ): Promise<AuthSessionResult> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new UnauthorizedException("Refresh token is missing");
    }

    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException("Invalid refresh session");
    }

    if (storedToken.revokedAt !== null) {
      // Token reuse detected: revoke all active sessions for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("Refresh session has been revoked");
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("Refresh session has expired");
    }

    if (storedToken.user.emailVerifiedAt === null) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("Email verification required");
    }

    const newRawRefreshToken = this.generateOpaqueRefreshToken();
    const newTokenHash = this.hashRefreshToken(newRawRefreshToken);
    const refreshTtlSeconds = this.configService.get(
      "JWT_REFRESH_TTL_SECONDS",
      { infer: true },
    );
    const expiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);

    await this.prisma.$transaction(async (tx) => {
      const replacement = await tx.refreshToken.create({
        data: {
          userId: storedToken.userId,
          tokenHash: newTokenHash,
          expiresAt,
          userAgent: meta.userAgent?.slice(0, 500) ?? null,
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        },
      });

      await tx.refreshToken.update({
        where: { id: storedToken.id },
        data: {
          revokedAt: new Date(),
          replacedByTokenId: replacement.id,
        },
      });
    });

    const userDto = this.usersService.toProfileDto(storedToken.user);
    const accessToken = await this.signAccessToken(userDto);

    return {
      user: userDto,
      tokens: {
        accessToken,
        refreshToken: newRawRefreshToken,
      },
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      return;
    }

    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueSession(
    user: User,
    meta: SessionMeta,
  ): Promise<AuthSessionResult> {
    const userDto = this.usersService.toProfileDto(user);
    const accessToken = await this.signAccessToken(userDto);
    const rawRefreshToken = this.generateOpaqueRefreshToken();
    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    const refreshTtlSeconds = this.configService.get(
      "JWT_REFRESH_TTL_SECONDS",
      { infer: true },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
        userAgent: meta.userAgent?.slice(0, 500) ?? null,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
      },
    });

    return {
      user: userDto,
      tokens: {
        accessToken,
        refreshToken: rawRefreshToken,
      },
    };
  }

  private async signAccessToken(user: UserProfileDto): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      lang: user.preferredLanguage,
      tz: user.timezone,
    };

    return this.jwtService.signAsync(payload, {
      secret: this.configService.get("JWT_ACCESS_SECRET", { infer: true }),
      expiresIn: this.configService.get("JWT_ACCESS_TTL_SECONDS", {
        infer: true,
      }),
    });
  }

  private async sendVerificationEmailOrCleanup(
    params: {
      to: string;
      fullName: string;
      locale: SupportedLocale;
      rawToken: string;
      expiresInSeconds: number;
    },
    tokenHash: string,
  ): Promise<void> {
    try {
      await this.mailService.sendEmailVerification(params);
    } catch (error) {
      await this.prisma.emailVerificationToken
        .deleteMany({ where: { tokenHash } })
        .catch(() => undefined);
      this.logger.error(
        `Failed to send verification email to ${params.to}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        "Unable to send verification email right now. Please try again shortly.",
      );
    }
  }

  private resolveLocale(value: string): SupportedLocale {
    return SUPPORTED_LOCALES.includes(value as SupportedLocale)
      ? (value as SupportedLocale)
      : DEFAULT_LOCALE;
  }

  private generateOpaqueRefreshToken(): string {
    return randomBytes(48).toString("base64url");
  }

  private generateOpaqueVerificationToken(): string {
    return randomBytes(32).toString("base64url");
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const cooldownSeconds = this.configService.get(
      "PASSWORD_RESET_COOLDOWN_SECONDS",
      { infer: true },
    );
    const ttlSeconds = this.configService.get("PASSWORD_RESET_TTL_SECONDS", {
      infer: true,
    });

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return {
        accepted: true,
        cooldownSeconds,
      };
    }

    const now = new Date();
    const latestToken = await this.prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    if (
      latestToken &&
      now.getTime() - latestToken.createdAt.getTime() < cooldownSeconds * 1000
    ) {
      return {
        accepted: true,
        cooldownSeconds,
      };
    }

    const rawToken = this.generateOpaqueVerificationToken();
    const tokenHash = this.hashPasswordResetToken(rawToken);
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    try {
      await this.mailService.sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        locale: this.resolveLocale(user.preferredLanguage),
        rawToken,
        expiresInSeconds: ttlSeconds,
      });
    } catch (error) {
      await this.prisma.passwordResetToken
        .deleteMany({ where: { tokenHash } })
        .catch(() => undefined);
      this.logger.error(
        `Failed to send password reset email to ${user.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        "Unable to send password reset email right now. Please try again shortly.",
      );
    }

    return {
      accepted: true,
      cooldownSeconds,
    };
  }

  async resetPassword(
    dto: ResetPasswordDto,
    meta: SessionMeta = {},
  ): Promise<ResetPasswordResponseDto> {
    const rawToken = dto.token.trim();
    if (rawToken.length === 0) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.PASSWORD_RESET_TOKEN_INVALID,
        message: "Password reset link is invalid or has been replaced",
      });
    }

    const tokenHash = this.hashPasswordResetToken(rawToken);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.revokedAt !== null) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.PASSWORD_RESET_TOKEN_INVALID,
        message: "Password reset link is invalid or has been replaced",
      });
    }

    if (record.usedAt !== null) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.PASSWORD_RESET_TOKEN_ALREADY_USED,
        message: "This password reset link has already been used",
      });
    }

    const now = new Date();
    if (record.expiresAt.getTime() <= now.getTime()) {
      throw new BadRequestException({
        error: "Bad Request",
        code: AuthErrorCode.PASSWORD_RESET_TOKEN_EXPIRED,
        message: "Password reset link has expired. Please request a new one",
      });
    }

    const newHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          usedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        throw new BadRequestException({
          error: "Bad Request",
          code: AuthErrorCode.PASSWORD_RESET_TOKEN_ALREADY_USED,
          message: "This password reset link has already been used",
        });
      }

      await tx.passwordResetToken.updateMany({
        where: {
          userId: record.userId,
          id: { not: record.id },
          usedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      const user = await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash: newHash,
          emailVerifiedAt: record.user.emailVerifiedAt ?? now,
        },
      });

      await tx.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      });

      await this.auditLogsService.record(
        {
          ownerId: record.userId,
          actorUserId: record.userId,
          entityType: "USER",
          entityId: record.userId,
          action: AuditAction.UPDATE,
          reason: "PASSWORD_RESET",
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        },
        tx,
      );

      return user;
    });

    try {
      await this.mailService.sendPasswordChangedEmail({
        to: updatedUser.email,
        fullName: updatedUser.fullName,
        locale: this.resolveLocale(updatedUser.preferredLanguage),
        viaReset: true,
      });
    } catch (error) {
      this.logger.warn(
        `Password changed notice failed for ${updatedUser.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return { reset: true };
  }
}
