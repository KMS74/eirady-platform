import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_ACCESS_SECRET') {
        return 'unit_test_jwt_access_secret_32_chars_minimum';
      }
      if (key === 'JWT_ACCESS_TTL_SECONDS') {
        return 900;
      }
      if (key === 'JWT_REFRESH_TTL_SECONDS') {
        return 604800;
      }
      return undefined;
    }),
  };

  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    const usersService = new UsersService(
      mockPrisma as unknown as PrismaService,
    );
    const jwtService = new JwtService();
    authService = new AuthService(
      mockPrisma as unknown as PrismaService,
      usersService,
      jwtService,
      mockConfig as unknown as ConfigService<never, true>,
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'existing-id' });

    await expect(
      authService.register({
        fullName: 'Test Landlord',
        email: 'landlord@example.com',
        password: 'Password#1234',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects login when password verification fails', async () => {
    const hash = await argon2.hash('CorrectPassword#123', {
      type: argon2.argon2id,
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'u1',
      email: 'landlord@example.com',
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

  it('revokes all active refresh tokens for a user when a revoked refresh token is replayed', async () => {
    const rawToken = 'replayed-refresh-token';
    mockPrisma.refreshToken.findUnique.mockResolvedValueOnce({
      id: 'rt-1',
      userId: 'user-123',
      tokenHash: authService.hashRefreshToken(rawToken),
      revokedAt: new Date('2026-12-01T00:00:00Z'),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(authService.refresh(rawToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-123', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('provisions a 14-day Pro trial subscription atomically on registration', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 'u-new',
      email: 'newlandlord@example.eg',
      passwordHash: 'hashed',
      fullName: 'أحمد منصور',
      businessName: null,
      phone: '+201012345678',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.refreshToken.create.mockResolvedValueOnce({ id: 'rt-new' });

    const session = await authService.register({
      fullName: 'أحمد منصور',
      email: 'newlandlord@example.eg',
      phone: '+201012345678',
      password: 'Password#2026',
    });

    expect(session.user.email).toBe('newlandlord@example.eg');
    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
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
  });
});
