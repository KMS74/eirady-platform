import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  DEFAULT_LOCALE,
  DEFAULT_TIMEZONE,
  SubscriptionStatus,
  TRIAL_DAYS,
  TRIAL_PLAN,
  type UserProfileDto,
} from '@pms/shared';
import type { User } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import type { EnvConfig } from '../../config/env.config';
import { PrismaService } from '../../database/prisma.service';
import { UsersService } from '../users/users.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { JwtAccessPayload } from './guards/jwt-auth.guard';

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  async register(
    dto: RegisterDto,
    meta: SessionMeta = {},
  ): Promise<AuthSessionResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const trialEndsAt = new Date(
      Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000,
    );

    const createdUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: dto.fullName.trim(),
        phone:
          dto.phone && dto.phone.trim().length > 0 ? dto.phone.trim() : null,
        preferredLanguage: dto.preferredLanguage ?? DEFAULT_LOCALE,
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

    return this.issueSession(createdUser, meta);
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
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueSession(user, meta);
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: SessionMeta = {},
  ): Promise<AuthSessionResult> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh session');
    }

    if (storedToken.revokedAt !== null) {
      // Token reuse detected: revoke all active sessions for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh session has been revoked');
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh session has expired');
    }

    const newRawRefreshToken = this.generateOpaqueRefreshToken();
    const newTokenHash = this.hashRefreshToken(newRawRefreshToken);
    const refreshTtlSeconds = this.configService.get(
      'JWT_REFRESH_TTL_SECONDS',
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
      'JWT_REFRESH_TTL_SECONDS',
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
      secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      expiresIn: this.configService.get('JWT_ACCESS_TTL_SECONDS', {
        infer: true,
      }),
    });
  }

  private generateOpaqueRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }
}
