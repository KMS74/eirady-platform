import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthErrorCode } from '@pms/shared';
import type { AppRequest } from '../../common/types/http.types.js';
import { ALLOW_PENDING_DELETION_KEY } from '../../common/decorators/allow-pending-deletion.decorator.js';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';
import { PrismaService } from '../../database/prisma.service.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const ALLOWLISTED_PATHS = [
  '/auth/logout',
  '/auth/refresh',
  '/account/deletion/cancel',
  '/account/export',
];

@Injectable()
export class AccountDeletionGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context
      .switchToHttp()
      .getRequest<AppRequest & { user?: AuthenticatedUser }>();

    if (!req.user?.userId) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!MUTATING_METHODS.has((req.method ?? '').toUpperCase())) {
      return true;
    }

    const allowPendingDeletion = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PENDING_DELETION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (allowPendingDeletion) {
      return true;
    }

    const rawPath = (req.path || req.originalUrl || '').split('?')[0] || '';
    const normalizedPath = rawPath.replace(/\/+$/, '');
    if (ALLOWLISTED_PATHS.some((allowed) => normalizedPath.endsWith(allowed))) {
      return true;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, deletionScheduledAt: true },
    });

    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    if (user.deletionScheduledAt) {
      throw new HttpException(
        {
          statusCode: 423,
          error: 'Locked',
          code: AuthErrorCode.ACCOUNT_PENDING_DELETION,
          message:
            'Your account is scheduled for deletion. Cancel the deletion request in Data & Privacy settings to resume editing.',
        },
        423,
      );
    }

    return true;
  }
}
