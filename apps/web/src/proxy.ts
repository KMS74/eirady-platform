import { AUTH_COOKIE_NAMES } from '@eirady/shared';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/properties',
  '/units',
  '/tenants',
  '/leases',
  '/rent-schedules',
  '/maintenance',
  '/notifications',
  '/payments',
  '/expenses',
  '/reports',
  '/settings',
  '/billing',
];

const AUTH_ROUTES = ['/login', '/register'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasAccess = Boolean(
    request.cookies.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value,
  );
  const hasRefresh = Boolean(
    request.cookies.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !hasAccess && !hasRefresh) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (AUTH_ROUTES.includes(pathname) && hasAccess) {
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/properties/:path*',
    '/units/:path*',
    '/tenants/:path*',
    '/leases/:path*',
    '/rent-schedules/:path*',
    '/maintenance/:path*',
    '/notifications/:path*',
    '/payments/:path*',
    '/expenses/:path*',
    '/reports/:path*',
    '/settings/:path*',
    '/billing/:path*',
    '/login',
    '/register',
  ],
};
