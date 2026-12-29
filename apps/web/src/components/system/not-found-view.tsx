'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  CreditCard,
  Home,
  LayoutDashboard,
  MessageSquare,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatusPageShell } from './status-page-shell';

export function NotFoundView() {
  const t = useTranslations('systemPages.notFound');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const isArabic = locale === 'ar';
  const BackArrow = isArabic ? ArrowRight : ArrowLeft;

  const quickLinks = [
    {
      href: '/dashboard',
      label: t('dashboardLink'),
      hint: t('dashboardHint'),
      icon: LayoutDashboard,
    },
    {
      href: '/pricing',
      label: t('pricingLink'),
      hint: t('pricingHint'),
      icon: CreditCard,
    },
    {
      href: '/contact',
      label: t('contactLink'),
      hint: t('contactHint'),
      icon: MessageSquare,
    },
  ] as const;

  return (
    <StatusPageShell tone="brand" maxWidthClassName="max-w-xl">
      <div className="flex flex-col items-center text-center">
        {/* Architectural 404 Visual Header */}
        <div className="relative mb-4 flex items-center justify-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand/25 bg-brand-subtle text-brand shadow-brand-glow sm:h-16 sm:w-16">
            <Compass className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />
          </div>
          <span
            dir="ltr"
            aria-hidden="true"
            className="select-none bg-linear-to-b from-foreground to-foreground/55 bg-clip-text font-display text-6xl font-extrabold tracking-tight text-transparent tabular-nums sm:text-7xl"
          >
            404
          </span>
        </div>

        {/* Status Badge */}
        <Badge variant="brand" className="mb-3 px-3 py-1 text-xs">
          {t('badge')}
        </Badge>

        {/* Heading & Description */}
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('title')}
        </h1>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          {t('description')}
        </p>

        {/* Primary & Secondary Actions */}
        <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:justify-center">
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            size="lg"
            className="w-full sm:w-auto"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t('homeCta')}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => router.back()}
            className="w-full sm:w-auto"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{t('backCta')}</span>
          </Button>
        </div>

        {/* Helpful Quick Destinations */}
        <div className="mt-8 w-full border-t border-border/70 pt-6">
          <p className="mb-3 text-xs font-medium text-muted-foreground">
            {t('quickLinksTitle')}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="glass-subtle group flex items-center gap-3 rounded-xl px-3.5 py-3 text-start transition-all duration-150 hover:border-brand/45 hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:flex-col sm:items-center sm:gap-1.5 sm:text-center"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand transition-transform duration-150 group-hover:scale-105">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {item.label}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {item.hint}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </StatusPageShell>
  );
}
