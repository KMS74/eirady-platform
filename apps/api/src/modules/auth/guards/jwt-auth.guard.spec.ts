import { vi } from 'vitest';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import { AUTH_COOKIE_NAMES } from '@eirady/shared';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator.js';
import type { EnvConfig } from '@/config/env.config.js';
import type { PrismaService } from '@/database/prisma.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const verifyAsync = vi.fn();
  const findUnique = vi.fn();
  const clearCookie = vi.fn();

  const jwtService = { verifyAsync } as unknown as JwtService;
  const prisma = { user: { findUnique } } as unknown as PrismaService;
  const configService = {
    get: vi.fn((key: string) => {
      if (key === 'JWT_ACCESS_SECRET') return 'test-secret-32-chars-minimum-1234';
      if (key === 'NODE_ENV') return 'test';
      if (key === 'COOKIE_DOMAIN') return undefined;
      return undefined;
    }),
  } as unknown as ConfigService<EnvConfig, true>;

  let reflector: Reflector;
  let guard: JwtAuthGuard;

  function buildContext(req: Record<string, unknown>): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => ({ clearCookie }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === IS_PUBLIC_KEY) return false;
      return undefined;
    });
    guard = new JwtAuthGuard(reflector, jwtService, configService, prisma);
  });

  it('allows @Public() routes without checking token or database', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const ctx = buildContext({ headers: {}, cookies: {} });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(verifyAsync).not.toHaveBeenCalled();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('throws 401 without clearing refresh cookie when access token is expired/invalid', async () => {
    verifyAsync.mockRejectedValueOnce(new Error('jwt expired'));
    const ctx = buildContext({
      headers: {},
      cookies: { [AUTH_COOKIE_NAMES.ACCESS_TOKEN]: 'expired-token' },
    });

    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(clearCookie).not.toHaveBeenCalled();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('throws 401 and clears auth cookies when a valid JWT belongs to a deleted user', async () => {
    verifyAsync.mockResolvedValueOnce({
      sub: 'deleted-user-id',
      email: 'deleted@eirady.eg',
      lang: 'ar',
      tz: 'Africa/Cairo',
    });
    findUnique.mockResolvedValueOnce(null);

    const ctx = buildContext({
      headers: {},
      cookies: { [AUTH_COOKIE_NAMES.ACCESS_TOKEN]: 'valid-stale-token' },
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      'User account no longer exists',
    );
    expect(clearCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAMES.ACCESS_TOKEN,
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(clearCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAMES.REFRESH_TOKEN,
      expect.objectContaining({ httpOnly: true, path: '/api/v1/auth' }),
    );
  });

  it('hydrates request.user from the live database record when the user exists', async () => {
    verifyAsync.mockResolvedValueOnce({
      sub: 'user-1',
      email: 'old@eirady.eg',
      lang: 'ar',
      tz: 'Africa/Cairo',
    });
    findUnique.mockResolvedValueOnce({
      id: 'user-1',
      email: 'karim.hassan@eirady.eg',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
    });

    const req: Record<string, unknown> = {
      headers: {},
      cookies: { [AUTH_COOKIE_NAMES.ACCESS_TOKEN]: 'valid-token' },
    };
    const ctx = buildContext(req);

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req['user']).toEqual({
      userId: 'user-1',
      email: 'karim.hassan@eirady.eg',
      preferredLanguage: 'en',
      timezone: 'Africa/Cairo',
    });
    expect(clearCookie).not.toHaveBeenCalled();
  });
});
