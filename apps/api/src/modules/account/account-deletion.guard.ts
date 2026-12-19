import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { AuthErrorCode } from '@pms/shared';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../database/prisma.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const ALLOWLISTED_PATHS = [
  '/auth/logout',
  '/auth/refresh',
  '/account/deletion/cancel',
  '/account/export',
];

@Injectable()
export class AccountDeletionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    if (!req.user?.userId) {
      return true;
    }

    if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
      return true;
    }

    const requestPath = req.path || req.originalUrl || '';
    if (ALLOWLISTED_PATHS.some((allowed) => requestPath.endsWith(allowed))) {
      return true;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { deletionScheduledAt: true },
    });

    if (user?.deletionScheduledAt) {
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
