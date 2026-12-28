'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { EIRADY_EASE } from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

export interface StatusPageShellProps {
  children: React.ReactNode;
  /** Visual accent tone for the ambient backdrop halo and card accent stripe. */
  tone?: 'brand' | 'destructive';
  /** Max width container class for the centered card. */
  maxWidthClassName?: string;
  className?: string;
}

export function StatusPageShell({
  children,
  tone = 'brand',
  maxWidthClassName = 'max-w-xl',
  className,
}: StatusPageShellProps) {
  const tApp = useTranslations('app');

  return (
    <div
      className={cn(
        'relative flex min-h-dvh flex-col overflow-hidden bg-transparent text-foreground',
        className,
      )}
    >
      {/* Architectural dot backdrop + ambient tone halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.045)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_20%,transparent_100%)]" />
        <div
          className={cn(
            'absolute left-1/2 top-1/4 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl sm:h-96 sm:w-96',
            tone === 'destructive'
              ? 'bg-destructive/12 dark:bg-destructive/16'
              : 'bg-emerald-400/14 dark:bg-emerald-500/15',
          )}
        />
      </div>

      {/* Minimal Top Bar: Brand + Utility Pill */}
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLogoMark size="sm" />
          <span className="truncate font-display text-base font-bold tracking-tight">
            {tApp('brand')}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-0.5 dark:bg-white/[0.03]">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
      </header>

      {/* Centered Elevated Card Container */}
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: EIRADY_EASE }}
          className={cn('w-full', maxWidthClassName)}
        >
          <div className="glass-panel overflow-hidden rounded-2xl">
            <div
              aria-hidden="true"
              className={cn(
                'h-1 w-full',
                tone === 'destructive'
                  ? 'bg-linear-to-r from-destructive via-rose-500 to-amber-500'
                  : 'bg-linear-to-r from-emerald-600 via-emerald-400 to-teal-500',
              )}
            />
            <div className="p-5 sm:p-8">{children}</div>
          </div>
        </motion.div>
      </main>

      {/* Subtle Footer */}
      <footer className="px-4 py-5 text-center text-xs text-muted-foreground">
        <span>{tApp('brand')}</span>
        <span className="mx-1.5 opacity-50" aria-hidden="true">
          ·
        </span>
        <span>{tApp('tagline')}</span>
      </footer>
    </div>
  );
}
