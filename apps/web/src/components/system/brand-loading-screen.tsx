'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { BrandLogoMark } from '@/components/brand/brand-logo';

export function BrandLoadingScreen() {
  const t = useTranslations('systemPages.loading');
  const tApp = useTranslations('app');

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('ariaLabel')}
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-transparent px-4 py-12 text-foreground"
    >
      {/* Subtle architectural dot backdrop + emerald halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.045)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_20%,transparent_100%)]" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/14 blur-3xl dark:bg-emerald-500/16 sm:h-80 sm:w-80" />
      </div>

      {/* Centered Branded Loading Card */}
      <div className="glass-panel flex w-full max-w-xs flex-col items-center rounded-2xl px-6 py-8 text-center sm:max-w-sm sm:px-8 sm:py-9">
        <div className="relative mb-5 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute -inset-2.5 animate-pulse rounded-2xl bg-brand/15 blur-md"
          />
          <BrandLogoMark size="lg" className="relative h-14 w-14 rounded-2xl" />
        </div>

        <p className="font-display text-base font-bold tracking-tight text-foreground">
          {tApp('brand')}
        </p>
        <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
          {t('title')}
        </p>

        {/* Smooth Indeterminate Emerald Progress Bar */}
        <div
          aria-hidden="true"
          className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className="animate-verify-indeterminate h-full w-2/5 rounded-full bg-linear-to-r from-emerald-600 via-emerald-400 to-teal-400" />
        </div>

        <span className="sr-only">{t('subtitle')}</span>
      </div>
    </div>
  );
}
