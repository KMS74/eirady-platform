import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import type { Response } from 'express';

export interface AuthCookieOptions {
  isProduction: boolean;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  locale: SupportedLocale;
}

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; refreshToken: string },
  options: AuthCookieOptions,
): void {
  res.cookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
    httpOnly: true,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: options.accessTtlSeconds * 1000,
  });

  res.cookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
    httpOnly: true,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: options.refreshTtlSeconds * 1000,
  });

  res.cookie(AUTH_COOKIE_NAMES.LOCALE, options.locale, {
    httpOnly: false,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response, isProduction: boolean): void {
  res.clearCookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  });

  res.clearCookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
}
