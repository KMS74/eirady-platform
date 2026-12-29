import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  AUTH_COOKIE_NAMES,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@pms/shared';
import type { AppRequest } from '../../../common/types/http.types.js';
import type { AuthenticatedRequest } from '../../../common/decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import type { EnvConfig } from '../../../config/env.config.js';

export interface JwtAccessPayload {
  sub: string;
  email: string;
  lang: SupportedLocale;
  tz: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractAccessToken(request);
    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(
        token,
        {
          secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
        },
      );

      const preferredLanguage: SupportedLocale = SUPPORTED_LOCALES.includes(
        payload.lang,
      )
        ? payload.lang
        : 'ar';

      request.user = {
        userId: payload.sub,
        email: payload.email,
        preferredLanguage,
        timezone: payload.tz || 'Africa/Cairo',
      };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }

  private extractAccessToken(request: AppRequest): string | null {
    const cookieToken: unknown =
      request.cookies?.[AUTH_COOKIE_NAMES.ACCESS_TOKEN];
    if (typeof cookieToken === 'string' && cookieToken.length > 0) {
      return cookieToken;
    }

    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      return bearer.length > 0 ? bearer : null;
    }

    return null;
  }
}
