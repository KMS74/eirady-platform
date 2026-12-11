import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { SupportedLocale } from '@pms/shared';
import type { Request } from 'express';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  preferredLanguage: SupportedLocale;
  timezone: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) {
      throw new Error('CurrentUser decorator used on an unauthenticated route');
    }
    return request.user;
  },
);
