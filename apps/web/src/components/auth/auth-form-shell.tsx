'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { EIRADY_EASE } from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';

export function AuthFormShell({ children }: { children: React.ReactNode }) {
  const tApp = useTranslations('app');
  const tNav = useTranslations('nav');
  const locale = useLocale() as SupportedLocale;
  const pathname = usePathname();
  const isArabic = locale === 'ar';
  const BackArrow = isArabic ? ArrowRight : ArrowLeft;

  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden lg:col-span-6">
      {/* Subtle architectural dot backdrop + breathing emerald halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.045)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_20%,transparent_100%)]" />
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.55, 0.82, 0.55] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-1/2 top-1/4 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-400/14 blur-3xl dark:bg-emerald-500/15"
        />
      </div>

      {/* Unified Top Bar with Back-to-Home + Utility Pill */}
      <header className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
          >
            <BrandLogoMark size="sm" />
            <span className="truncate font-display text-base font-bold tracking-tight">
              {tApp('brand')}
            </span>
          </Link>

          <Button
            render={<Link href="/" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="hidden h-9 gap-1.5 rounded-xl px-3 text-xs font-medium text-muted-foreground hover:text-foreground lg:inline-flex"
          >
            <BackArrow className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tNav('backToHome')}</span>
          </Button>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-0.5 dark:bg-white/[0.03]">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
      </header>

      {/* Smooth Route-Aware Form Container */}
      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-8">
        <div className="w-full max-w-md">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.985 }}
              transition={{ duration: 0.32, ease: EIRADY_EASE }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
