'use client';

import * as React from 'react';
import {
  AUTH_COOKIE_NAMES,
  DEFAULT_LOCALE,
  type SupportedLocale,
} from '@eirady/shared';
import * as Sentry from '@sentry/nextjs';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import './globals.css';

const GLOBAL_ERROR_COPY: Record<
  SupportedLocale,
  {
    brand: string;
    badge: string;
    title: string;
    description: string;
    referenceLabel: string;
    retryCta: string;
    homeCta: string;
  }
> = {
  ar: {
    brand: 'إيرادي',
    badge: 'حدث خطأ غير متوقع',
    title: 'تعذّر تحميل التطبيق',
    description:
      'حدث خطأ غير متوقع أثناء تحميل هذه الصفحة. بياناتك آمنة تماماً — حاول إعادة المحاولة أو العودة للصفحة الرئيسية.',
    referenceLabel: 'رمز المرجع',
    retryCta: 'إعادة المحاولة',
    homeCta: 'العودة للرئيسية',
  },
  en: {
    brand: 'Eirady',
    badge: 'Unexpected Error',
    title: 'Something went wrong',
    description:
      'An unexpected error occurred while loading the application. Your data is safe—try again or return to the homepage.',
    referenceLabel: 'Error Reference',
    retryCta: 'Try Again',
    homeCta: 'Back to Homepage',
  },
};

function detectClientLocale(): SupportedLocale {
  if (typeof document === 'undefined') return DEFAULT_LOCALE;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${AUTH_COOKIE_NAMES.LOCALE}=([^;]+)`),
  );
  const value = match ? decodeURIComponent(match[1] ?? '') : DEFAULT_LOCALE;
  return value === 'en' || value === 'ar' ? value : DEFAULT_LOCALE;
}

const emptySubscribe = () => () => {};

function detectClientDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const storedTheme = window.localStorage.getItem('theme');
    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)',
    ).matches;
    return storedTheme === 'dark' || (storedTheme !== 'light' && prefersDark);
  } catch {
    return false;
  }
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = React.useSyncExternalStore(
    emptySubscribe,
    detectClientLocale,
    () => DEFAULT_LOCALE,
  );
  const isDark = React.useSyncExternalStore(
    emptySubscribe,
    detectClientDarkMode,
    () => false,
  );

  React.useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
  }, [error]);

  const copy = GLOBAL_ERROR_COPY[locale];
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      className={isDark ? 'dark' : undefined}
    >
      <body className="min-h-dvh overflow-x-hidden bg-background font-sans text-foreground antialiased">
        <div className="relative flex min-h-dvh flex-col overflow-hidden">
          {/* Ambient backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
          >
            <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.045)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_20%,transparent_100%)]" />
            <div className="absolute left-1/2 top-1/4 h-72 w-72 -translate-x-1/2 rounded-full bg-destructive/12 blur-3xl dark:bg-destructive/16 sm:h-96 sm:w-96" />
          </div>

          {/* Minimal Top Brand Bar */}
          <header className="mx-auto flex h-14 w-full max-w-6xl items-center px-4 sm:h-16 sm:px-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogoMark size="sm" />
              <span className="font-display text-base font-bold tracking-tight">
                {copy.brand}
              </span>
            </Link>
          </header>

          {/* Centered Error Card */}
          <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
            <div className="w-full max-w-lg">
              <div className="glass-panel overflow-hidden rounded-2xl">
                <div
                  aria-hidden="true"
                  className="h-1 w-full bg-linear-to-r from-destructive via-rose-500 to-amber-500"
                />
                <div
                  role="alert"
                  className="flex flex-col items-center p-5 text-center sm:p-8"
                >
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/25 bg-destructive/10 text-destructive">
                    <AlertTriangle className="h-8 w-8" aria-hidden="true" />
                  </div>

                  <span className="mb-3 inline-flex items-center rounded-full bg-destructive/12 px-3 py-1 text-xs font-semibold text-destructive">
                    {copy.badge}
                  </span>

                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {copy.title}
                  </h1>
                  <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {copy.description}
                  </p>

                  {error.digest ? (
                    <div className="glass-subtle mt-5 inline-flex max-w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs">
                      <span className="shrink-0 font-medium text-muted-foreground">
                        {copy.referenceLabel}:
                      </span>
                      <code
                        dir="ltr"
                        className="truncate font-mono text-[11px] font-semibold text-foreground tabular-nums"
                      >
                        {error.digest}
                      </code>
                    </div>
                  ) : null}

                  <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:justify-center">
                    <button
                      type="button"
                      onClick={() => reset()}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-medium text-brand-foreground shadow-brand-glow transition-colors hover:bg-brand/92 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/25 sm:w-auto"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.retryCta}</span>
                    </button>

                    <Link
                      href="/"
                      className="glass-input inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-medium text-foreground transition-colors hover:border-brand/50 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/25 sm:w-auto"
                    >
                      <Home className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.homeCta}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
