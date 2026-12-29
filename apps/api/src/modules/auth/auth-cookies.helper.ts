import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import type { AppResponse } from '../../common/types/http.types.js';

export interface AuthCookieOptions {
  isProduction: boolean;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  locale: SupportedLocale;
  cookieDomain?: string;
}

export function setAuthCookies(
  res: AppResponse,
  tokens: { accessToken: string; refreshToken: string },
  options: AuthCookieOptions,
): void {
  const domain =
    options.cookieDomain && options.cookieDomain.trim().length > 0
      ? options.cookieDomain.trim()
      : undefined;

  res.cookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
    httpOnly: true,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/',
    ...(domain ? { domain } : {}),
    maxAge: options.accessTtlSeconds * 1000,
  });

  res.cookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
    httpOnly: true,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
    ...(domain ? { domain } : {}),
    maxAge: options.refreshTtlSeconds * 1000,
  });

  res.cookie(AUTH_COOKIE_NAMES.LOCALE, options.locale, {
    httpOnly: false,
    secure: options.isProduction,
    sameSite: 'lax',
    path: '/',
    ...(domain ? { domain } : {}),
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(
  res: AppResponse,
  isProduction: boolean,
  cookieDomain?: string,
): void {
  const domain =
    cookieDomain && cookieDomain.trim().length > 0
      ? cookieDomain.trim()
      : undefined;

  res.clearCookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    ...(domain ? { domain } : {}),
  });

  res.clearCookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
    ...(domain ? { domain } : {}),
  });
}
