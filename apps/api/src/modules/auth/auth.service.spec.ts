import { vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthErrorCode } from '@eirady/shared';
import * as argon2 from 'argon2';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { MailService } from '@/modules/mail/mail.service.js';
import { UsersService } from '@/modules/users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    subscription: {
      update: vi.fn(),
    },
    refreshToken: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    emailVerificationToken: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    passwordResetToken: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const mockConfig = {
    get: vi.fn((key: string): string | number | undefined => {
      if (key === 'JWT_ACCESS_SECRET') {
        return 'unit_test_jwt_access_secret_32_chars_minimum';
      }
      if (key === 'JWT_ACCESS_TTL_SECONDS') {
        return 900;
      }
      if (key === 'JWT_REFRESH_TTL_SECONDS') {
        return 604800;
      }
      if (key === 'EMAIL_VERIFICATION_TTL_SECONDS') {
        return 86400;
      }
      if (key === 'EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS') {
        return 60;
      }
      if (key === 'PASSWORD_RESET_TTL_SECONDS') {
        return 1800;
      }
      if (key === 'PASSWORD_RESET_COOLDOWN_SECONDS') {
        return 60;
      }
      return undefined;
    }),
  };

  const mockMailService = {
    sendEmailVerification: vi.fn().mockResolvedValue({
      messageId: 'mock-msg-1',
      verificationUrl: 'http://localhost:3000/verify-email?token=mock',
    }),
    sendWelcomeEmail: vi.fn().mockResolvedValue({
      messageId: 'mock-welcome-1',
      dashboardUrl: 'http://localhost:3000/dashboard',
    }),
    sendPasswordResetEmail: vi.fn().mockResolvedValue({
      messageId: 'mock-reset-1',
      resetUrl: 'http://localhost:3000/reset-password?token=mock',
    }),
    sendPasswordChangedEmail: vi.fn().mockResolvedValue({
      messageId: 'mock-changed-1',
    }),
  };

  const mockAuditLogsService = {
    record: vi.fn().mockResolvedValue(undefined),
  };

  let authService: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      async (cbOrOps: ((tx: unknown) => unknown) | Promise<unknown>[]) =>
        Array.isArray(cbOrOps) ? Promise.all(cbOrOps) : cbOrOps(mockPrisma),
    );
    const usersService = new UsersService(
      mockPrisma as unknown as PrismaService,
      mockAuditLogsService as unknown as AuditLogsService,
      mockMailService as unknown as MailService,
    );
    const jwtService = new JwtService();
    authService = new AuthService(
      mockPrisma as unknown as PrismaService,
      usersService,
      jwtService,
      mockConfig as unknown as ConfigService<never, true>,
      mockMailService as unknown as MailService,
      mockAuditLogsService as unknown as AuditLogsService,
    );
  });

  it('rejects duplicate verified email registration with ConflictException', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'existing-id',
      emailVerifiedAt: new Date('2026-12-10T00:00:00Z'),
    });

    await expect(
      authService.register({
        fullName: 'Test Landlord',
        email: 'landlord@example.com',
        password: 'Password#1234',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();
  });

  it('allows re-registration for an unverified email, rotates active tokens, and sends a fresh email', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-unverified',
      email: 'pending@example.eg',
      emailVerifiedAt: null,
      fullName: 'Old Name',
      preferredLanguage: 'ar',
    });
    mockPrisma.emailVerificationToken.findFirst.mockResolvedValueOnce({
      id: 'tok-old',
      createdAt: new Date(Date.now() - 120_000),
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    mockPrisma.user.update.mockResolvedValueOnce({
      id: 'u-unverified',
      email: 'pending@example.eg',
      emailVerifiedAt: null,
      passwordHash: 'new-hash',
      fullName: 'New Name',
      businessName: null,
      phone: null,
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.emailVerificationToken.updateMany.mockResolvedValueOnce({
      count: 1,
    });
    mockPrisma.emailVerificationToken.create.mockResolvedValueOnce({
      id: 'tok-new',
    });

    const result = await authService.register({
      fullName: 'New Name',
      email: 'pending@example.eg',
      password: 'Password#2026',
      preferredLanguage: 'en',
    });

    expect(result.verificationRequired).toBe(true);
    expect(result.user.emailVerifiedAt).toBeNull();
    expect(mockPrisma.emailVerificationToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u-unverified', usedAt: null, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mockMailService.sendEmailVerification).toHaveBeenCalledTimes(1);
    expect(mockPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('prevents pre-verification account takeover by refusing to overwrite passwordHash during resend cooldown (C1)', async () => {
    const now = new Date();
    const tokenExpiry = new Date(now.getTime() + 86_400_000);
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-victim',
      email: 'victim@example.eg',
      emailVerifiedAt: null,
      passwordHash: 'victim-original-argon2-hash',
      fullName: 'Victim Landlord',
      businessName: null,
      phone: '+201000000001',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      deletionScheduledAt: null,
      createdAt: now,
      updatedAt: now,
    });
    mockPrisma.emailVerificationToken.findFirst.mockResolvedValueOnce({
      id: 'tok-active',
      createdAt: new Date(now.getTime() - 5_000), // 5s ago (< 60s cooldown)
      expiresAt: tokenExpiry,
    });

    const result = await authService.register({
      fullName: 'Attacker Name',
      email: 'victim@example.eg',
      password: 'AttackerPassword#999',
      preferredLanguage: 'en',
    });

    expect(result.verificationRequired).toBe(true);
    expect(result.user.fullName).toBe('Victim Landlord');
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
    expect(mockPrisma.emailVerificationToken.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.emailVerificationToken.create).not.toHaveBeenCalled();
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();
  });

  it('rejects login when password verification fails (even if unverified)', async () => {
    const hash = await argon2.hash('CorrectPassword#123', {
      type: argon2.argon2id,
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u1',
      email: 'landlord@example.com',
      emailVerifiedAt: null,
      passwordHash: hash,
      fullName: 'Landlord',
      businessName: null,
      phone: null,
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      authService.login({
        email: 'landlord@example.com',
        password: 'WrongPassword#999',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('blocks login with ForbiddenException EMAIL_NOT_VERIFIED when password matches but email is unverified', async () => {
    const hash = await argon2.hash('CorrectPassword#123', {
      type: argon2.argon2id,
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u1',
      email: 'landlord@example.com',
      emailVerifiedAt: null,
      passwordHash: hash,
      fullName: 'Landlord',
      businessName: null,
      phone: null,
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    try {
      await authService.login({
        email: 'landlord@example.com',
        password: 'CorrectPassword#123',
      });
      throw new Error('Expected ForbiddenException');
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenException);
      const response = (err as ForbiddenException).getResponse() as Record<
        string,
        unknown
      >;
      expect(response['code']).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);
    }
    expect(mockPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('revokes all active refresh tokens for a user when a revoked refresh token is replayed', async () => {
    const rawToken = 'replayed-refresh-token';
    mockPrisma.refreshToken.findUnique.mockResolvedValueOnce({
      id: 'rt-1',
      userId: 'user-123',
      tokenHash: authService.hashRefreshToken(rawToken),
      revokedAt: new Date('2026-12-01T00:00:00Z'),
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'user-123',
        emailVerifiedAt: new Date('2026-12-01T00:00:00Z'),
      },
    });

    await expect(authService.refresh(rawToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-123', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('provisions a 14-day Pro trial subscription atomically, creates hashed token, sends email, and issues no session on registration', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 'u-new',
      email: 'newlandlord@example.eg',
      emailVerifiedAt: null,
      passwordHash: 'hashed',
      fullName: 'أحمد منصور',
      businessName: null,
      phone: '+201012345678',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.emailVerificationToken.create.mockResolvedValueOnce({
      id: 'evt-1',
    });

    const result = await authService.register({
      fullName: 'أحمد منصور',
      email: 'newlandlord@example.eg',
      phone: '+201012345678',
      password: 'Password#2026',
    });

    expect(result.verificationRequired).toBe(true);
    expect(result.user.email).toBe('newlandlord@example.eg');
    expect(result.user.emailVerifiedAt).toBeNull();
    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          emailVerifiedAt: null,
          subscription: {
            create: expect.objectContaining({
              plan: 'PRO',
              status: 'TRIALING',
              trialEndsAt: expect.any(Date),
            }),
          },
        }),
      }),
    );
    expect(mockPrisma.emailVerificationToken.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'u-new',
        email: 'newlandlord@example.eg',
        tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        expiresAt: expect.any(Date),
      }),
    });
    expect(mockMailService.sendEmailVerification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'newlandlord@example.eg',
        locale: 'ar',
        rawToken: expect.any(String),
      }),
    );
    expect(mockPrisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('verifies email atomically, refreshes trial window, and issues auth session', async () => {
    const rawToken = 'valid-opaque-token';
    const tokenHash = authService.hashVerificationToken(rawToken);
    const now = new Date();

    mockPrisma.emailVerificationToken.findUnique.mockResolvedValueOnce({
      id: 'evt-1',
      userId: 'u-1',
      email: 'landlord@example.eg',
      tokenHash,
      expiresAt: new Date(now.getTime() + 3600_000),
      usedAt: null,
      revokedAt: null,
      user: {
        id: 'u-1',
        email: 'landlord@example.eg',
        emailVerifiedAt: null,
        passwordHash: 'hashed',
        fullName: 'أحمد منصور',
        businessName: null,
        phone: null,
        preferredLanguage: 'ar',
        timezone: 'Africa/Cairo',
        createdAt: now,
        updatedAt: now,
        subscription: {
          id: 'sub-1',
          status: 'TRIALING',
        },
      },
    });
    mockPrisma.emailVerificationToken.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    mockPrisma.user.update.mockResolvedValueOnce({
      id: 'u-1',
      email: 'landlord@example.eg',
      emailVerifiedAt: now,
      passwordHash: 'hashed',
      fullName: 'أحمد منصور',
      businessName: null,
      phone: null,
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      createdAt: now,
      updatedAt: now,
    });
    mockPrisma.subscription.update.mockResolvedValueOnce({ id: 'sub-1' });
    mockPrisma.refreshToken.create.mockResolvedValueOnce({ id: 'rt-1' });

    const session = await authService.verifyEmail({ token: rawToken });

    expect(session.user.emailVerifiedAt).not.toBeNull();
    expect(session.tokens.accessToken).toEqual(expect.any(String));
    expect(session.tokens.refreshToken).toEqual(expect.any(String));
    expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub-1' },
      data: { trialEndsAt: expect.any(Date) },
    });
    expect(mockMailService.sendWelcomeEmail).toHaveBeenCalledWith({
      to: 'landlord@example.eg',
      fullName: 'أحمد منصور',
      locale: 'ar',
      trialDays: 14,
    });
  });

  it('uses TRIAL_DAYS_OVERRIDE (e.g. 12 days) during register and verifyEmail', async () => {
    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const baseImpl = mockConfig.get.getMockImplementation()!;
    mockConfig.get.mockImplementation((key: string) =>
      key === 'TRIAL_DAYS_OVERRIDE' ? 12 : baseImpl(key),
    );

    try {
      const beforeRegister = Date.now();
      mockPrisma.user.findUnique.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValueOnce({
        id: 'u-12d',
        email: 'twelve@example.eg',
        emailVerifiedAt: null,
        passwordHash: 'hashed',
        fullName: 'Twelve Day Trial',
        businessName: null,
        phone: null,
        preferredLanguage: 'en',
        timezone: 'Africa/Cairo',
        createdAt: new Date(beforeRegister),
        updatedAt: new Date(beforeRegister),
      });
      mockPrisma.emailVerificationToken.create.mockResolvedValueOnce({
        id: 'evt-12d',
      });

      await authService.register({
        fullName: 'Twelve Day Trial',
        email: 'twelve@example.eg',
        password: 'Password#2026',
        preferredLanguage: 'en',
      });

      const registerCall = mockPrisma.user.create.mock.calls[0]?.[0] as {
        data: { subscription: { create: { trialEndsAt: Date } } };
      };
      const registerTrialMs =
        registerCall.data.subscription.create.trialEndsAt.getTime() -
        beforeRegister;
      expect(Math.round(registerTrialMs / MS_PER_DAY)).toBe(12);

      // Now verify email and check refreshed trialEndsAt + welcome email trialDays
      const rawToken = 'token-12d';
      const tokenHash = authService.hashVerificationToken(rawToken);
      const beforeVerify = Date.now();
      mockPrisma.emailVerificationToken.findUnique.mockResolvedValueOnce({
        id: 'evt-12d',
        userId: 'u-12d',
        email: 'twelve@example.eg',
        tokenHash,
        expiresAt: new Date(beforeVerify + 3600_000),
        usedAt: null,
        revokedAt: null,
        user: {
          id: 'u-12d',
          email: 'twelve@example.eg',
          emailVerifiedAt: null,
          passwordHash: 'hashed',
          fullName: 'Twelve Day Trial',
          businessName: null,
          phone: null,
          preferredLanguage: 'en',
          timezone: 'Africa/Cairo',
          createdAt: new Date(beforeVerify),
          updatedAt: new Date(beforeVerify),
          subscription: { id: 'sub-12d', status: 'TRIALING' },
        },
      });
      mockPrisma.emailVerificationToken.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });
      mockPrisma.user.update.mockResolvedValueOnce({
        id: 'u-12d',
        email: 'twelve@example.eg',
        emailVerifiedAt: new Date(beforeVerify),
        passwordHash: 'hashed',
        fullName: 'Twelve Day Trial',
        businessName: null,
        phone: null,
        preferredLanguage: 'en',
        timezone: 'Africa/Cairo',
        createdAt: new Date(beforeVerify),
        updatedAt: new Date(beforeVerify),
      });
      mockPrisma.subscription.update.mockResolvedValueOnce({ id: 'sub-12d' });
      mockPrisma.refreshToken.create.mockResolvedValueOnce({ id: 'rt-12d' });

      await authService.verifyEmail({ token: rawToken });

      const verifyUpdateCall = mockPrisma.subscription.update.mock
        .calls[0]?.[0] as { data: { trialEndsAt: Date } };
      const verifyTrialMs =
        verifyUpdateCall.data.trialEndsAt.getTime() - beforeVerify;
      expect(Math.round(verifyTrialMs / MS_PER_DAY)).toBe(12);
      expect(mockMailService.sendWelcomeEmail).toHaveBeenCalledWith({
        to: 'twelve@example.eg',
        fullName: 'Twelve Day Trial',
        locale: 'en',
        trialDays: 12,
      });
    } finally {
      mockConfig.get.mockImplementation(baseImpl);
    }
  });

  it('still completes email verification and issues session if welcome email fails', async () => {
    const rawToken = 'valid-opaque-token';
    const tokenHash = authService.hashVerificationToken(rawToken);
    const now = new Date();

    mockPrisma.emailVerificationToken.findUnique.mockResolvedValueOnce({
      id: 'evt-wfail',
      userId: 'u-wfail',
      email: 'landlord@example.eg',
      tokenHash,
      expiresAt: new Date(now.getTime() + 3600_000),
      usedAt: null,
      revokedAt: null,
      user: {
        id: 'u-wfail',
        email: 'landlord@example.eg',
        emailVerifiedAt: null,
        passwordHash: 'hashed',
        fullName: 'Landlord',
        businessName: null,
        phone: null,
        preferredLanguage: 'en',
        timezone: 'Africa/Cairo',
        createdAt: now,
        updatedAt: now,
        subscription: null,
      },
    });
    mockPrisma.emailVerificationToken.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    mockPrisma.user.update.mockResolvedValueOnce({
      id: 'u-wfail',
      email: 'landlord@example.eg',
      emailVerifiedAt: now,
      passwordHash: 'hashed',
      fullName: 'Landlord',
      businessName: null,
      phone: null,
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      createdAt: now,
      updatedAt: now,
    });
    mockPrisma.refreshToken.create.mockResolvedValueOnce({ id: 'rt-wfail' });
    mockMailService.sendWelcomeEmail.mockRejectedValueOnce(
      new Error('SMTP timeout'),
    );

    const session = await authService.verifyEmail({ token: rawToken });
    expect(session.user.emailVerifiedAt).not.toBeNull();
    expect(session.tokens.accessToken).toEqual(expect.any(String));
  });

  it('rejects expired and already-used verification tokens with specific AuthErrorCodes', async () => {
    mockPrisma.emailVerificationToken.findUnique.mockResolvedValueOnce({
      id: 'evt-exp',
      userId: 'u-1',
      email: 'landlord@example.eg',
      expiresAt: new Date(Date.now() - 1000),
      usedAt: null,
      revokedAt: null,
      user: { email: 'landlord@example.eg' },
    });

    await expect(
      authService.verifyEmail({ token: 'expired-token' }),
    ).rejects.toMatchObject({
      response: { code: AuthErrorCode.VERIFICATION_TOKEN_EXPIRED },
    });

    mockPrisma.emailVerificationToken.findUnique.mockResolvedValueOnce({
      id: 'evt-used',
      userId: 'u-1',
      email: 'landlord@example.eg',
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: new Date(),
      revokedAt: null,
      user: { email: 'landlord@example.eg' },
    });

    await expect(
      authService.verifyEmail({ token: 'used-token' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('handles resendVerification with anti-enumeration and cooldown protection', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    const unknownRes = await authService.resendVerification({
      email: 'missing@example.com',
    });
    expect(unknownRes).toEqual({ accepted: true, resendCooldownSeconds: 60 });
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-unv',
      email: 'pending@example.com',
      emailVerifiedAt: null,
      fullName: 'Pending User',
      preferredLanguage: 'en',
    });
    mockPrisma.emailVerificationToken.findFirst.mockResolvedValueOnce({
      id: 'evt-recent',
      createdAt: new Date(Date.now() - 10_000),
    });

    const cooldownRes = await authService.resendVerification({
      email: 'pending@example.com',
    });
    expect(cooldownRes).toEqual({ accepted: true, resendCooldownSeconds: 60 });
    expect(mockMailService.sendEmailVerification).not.toHaveBeenCalled();
  });

  it('deletes the unsent token and throws ServiceUnavailableException when mail transport fails', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 'u-fail',
      email: 'fail@example.eg',
      emailVerifiedAt: null,
      passwordHash: 'hashed',
      fullName: 'Test User',
      businessName: null,
      phone: null,
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.emailVerificationToken.create.mockResolvedValueOnce({
      id: 'evt-fail',
    });
    mockPrisma.emailVerificationToken.deleteMany.mockResolvedValueOnce({
      count: 1,
    });
    mockMailService.sendEmailVerification.mockRejectedValueOnce(
      new Error('SMTP connection refused'),
    );

    await expect(
      authService.register({
        fullName: 'Test User',
        email: 'fail@example.eg',
        password: 'Password#2026',
        preferredLanguage: 'en',
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(mockPrisma.emailVerificationToken.deleteMany).toHaveBeenCalledWith({
      where: { tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/) },
    });
  });

  it('handles forgotPassword with anti-enumeration and cooldown protection', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    const missingRes = await authService.forgotPassword({
      email: 'nobody@example.eg',
    });
    expect(missingRes).toEqual({ accepted: true, cooldownSeconds: 60 });
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-reset',
      email: 'landlord@example.eg',
      fullName: 'Landlord',
      preferredLanguage: 'ar',
    });
    mockPrisma.passwordResetToken.findFirst.mockResolvedValueOnce({
      id: 'prt-recent',
      createdAt: new Date(Date.now() - 10_000),
    });

    const cooldownRes = await authService.forgotPassword({
      email: 'landlord@example.eg',
    });
    expect(cooldownRes).toEqual({ accepted: true, cooldownSeconds: 60 });
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-reset',
      email: 'landlord@example.eg',
      fullName: 'Landlord',
      preferredLanguage: 'ar',
    });
    mockPrisma.passwordResetToken.findFirst.mockResolvedValueOnce(null);
    mockPrisma.passwordResetToken.updateMany.mockResolvedValueOnce({ count: 0 });
    mockPrisma.passwordResetToken.create.mockResolvedValueOnce({ id: 'prt-1' });

    const okRes = await authService.forgotPassword({
      email: 'landlord@example.eg',
    });
    expect(okRes).toEqual({ accepted: true, cooldownSeconds: 60 });
    expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
  });

  it('resets password, revokes all refresh tokens, and enforces single-use atomic claim race', async () => {
    const rawToken = 'reset_token_value_1234567890';
    const now = new Date();
    const record = {
      id: 'prt-ok',
      userId: 'u-reset',
      tokenHash: authService.hashPasswordResetToken(rawToken),
      expiresAt: new Date(now.getTime() + 600_000),
      usedAt: null,
      revokedAt: null,
      user: {
        id: 'u-reset',
        email: 'landlord@example.eg',
        fullName: 'Landlord',
        emailVerifiedAt: null,
        preferredLanguage: 'en',
      },
    };

    mockPrisma.passwordResetToken.findUnique.mockResolvedValueOnce(record);
    mockPrisma.passwordResetToken.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    mockPrisma.user.update.mockResolvedValueOnce({
      ...record.user,
      emailVerifiedAt: now,
    });
    mockPrisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 2 });

    const res = await authService.resetPassword({
      token: rawToken,
      newPassword: 'NewPassword#2026',
    });
    expect(res).toEqual({ reset: true });
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u-reset', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mockAuditLogsService.record).toHaveBeenCalledTimes(1);
    expect(mockMailService.sendPasswordChangedEmail).toHaveBeenCalledWith(
      expect.objectContaining({ viaReset: true }),
    );

    // Simulate concurrent claim race (updateMany returns count: 0)
    mockPrisma.passwordResetToken.findUnique.mockResolvedValueOnce(record);
    mockPrisma.passwordResetToken.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      authService.resetPassword({
        token: rawToken,
        newPassword: 'NewPassword#2026',
      }),
    ).rejects.toMatchObject({
      response: { code: AuthErrorCode.PASSWORD_RESET_TOKEN_ALREADY_USED },
    });
  });
});
