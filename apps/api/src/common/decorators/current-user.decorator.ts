import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { SupportedLocale } from '@eirady/shared';
import type { AppRequest } from '@/common/types/http.types.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  preferredLanguage: SupportedLocale;
  timezone: string;
}

export interface AuthenticatedRequest extends AppRequest {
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
