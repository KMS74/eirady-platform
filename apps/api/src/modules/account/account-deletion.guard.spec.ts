import { vi } from 'vitest';
import {
  ExecutionContext,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthErrorCode } from '@pms/shared';
import { ALLOW_PENDING_DELETION_KEY } from '../../common/decorators/allow-pending-deletion.decorator.js';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { AccountDeletionGuard } from './account-deletion.guard.js';

describe('AccountDeletionGuard', () => {
  const findUnique = vi.fn();
  const prisma = { user: { findUnique } } as unknown as PrismaService;
  let reflector: Reflector;
  let guard: AccountDeletionGuard;

  function buildContext(req: Record<string, unknown>): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === IS_PUBLIC_KEY) return false;
      if (key === ALLOW_PENDING_DELETION_KEY) return false;
      return undefined;
    });
    guard = new AccountDeletionGuard(prisma, reflector);
  });

  it('fails closed with 401 if req.user is missing on a protected route (C4)', async () => {
    const ctx = buildContext({ method: 'POST', path: '/api/v1/properties' });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects requests from already hard-deleted users holding an unexpired JWT (L4)', async () => {
    findUnique.mockResolvedValueOnce(null);
    const ctx = buildContext({
      method: 'POST',
      path: '/api/v1/properties',
      user: { userId: 'deleted-user' },
    });

    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('blocks mutating requests with HTTP 423 when deletionScheduledAt is set', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'u-1',
      deletionScheduledAt: new Date('2027-01-10T00:00:00Z'),
    });
    const ctx = buildContext({
      method: 'PATCH',
      path: '/api/v1/properties/123',
      user: { userId: 'u-1' },
    });

    try {
      await guard.canActivate(ctx);
      throw new Error('Expected HttpException 423');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(423);
      expect(
        ((err as HttpException).getResponse() as Record<string, unknown>)[
          'code'
        ],
      ).toBe(AuthErrorCode.ACCOUNT_PENDING_DELETION);
    }
  });

  it('permits routes decorated with @AllowPendingDeletion() or trailing-slash cancel path', async () => {
    const trailingSlashCtx = buildContext({
      method: 'POST',
      path: '/api/v1/account/deletion/cancel/',
      user: { userId: 'u-1' },
    });
    await expect(guard.canActivate(trailingSlashCtx)).resolves.toBe(true);
    expect(findUnique).not.toHaveBeenCalled();

    vi
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => key === ALLOW_PENDING_DELETION_KEY);
    const decoratedCtx = buildContext({
      method: 'POST',
      path: '/api/v1/custom-allowed',
      user: { userId: 'u-1' },
    });
    await expect(guard.canActivate(decoratedCtx)).resolves.toBe(true);
  });
});
