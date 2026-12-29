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
} from '@eirady/shared';
import type { AppRequest, AppResponse } from '@/common/types/http.types.js';
import type { AuthenticatedRequest } from '@/common/decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator.js';
import type { EnvConfig } from '@/config/env.config.js';
import { PrismaService } from '@/database/prisma.service.js';
import { clearAuthCookies } from '../auth-cookies.helper.js';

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
    private readonly prisma: PrismaService,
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

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        preferredLanguage: true,
        timezone: true,
      },
    });

    if (!user) {
      const response = context.switchToHttp().getResponse<AppResponse>();
      if (response && typeof response.clearCookie === 'function') {
        const isProd =
          this.configService.get('NODE_ENV', { infer: true }) === 'production';
        const cookieDomain = this.configService.get('COOKIE_DOMAIN', {
          infer: true,
        });
        clearAuthCookies(response, isProd, cookieDomain);
      }
      throw new UnauthorizedException('User account no longer exists');
    }

    const preferredLanguage: SupportedLocale = SUPPORTED_LOCALES.includes(
      user.preferredLanguage as SupportedLocale,
    )
      ? (user.preferredLanguage as SupportedLocale)
      : 'ar';

    request.user = {
      userId: user.id,
      email: user.email,
      preferredLanguage,
      timezone: user.timezone || 'Africa/Cairo',
    };
    return true;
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
