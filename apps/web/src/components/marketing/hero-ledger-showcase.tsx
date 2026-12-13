'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Building2, Download } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

export interface HeroLedgerShowcaseProps {
  isAuthenticated: boolean;
}

const TONE_BADGE_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30',
  crimson: 'bg-red-500/15 text-red-300 ring-1 ring-red-400/30',
  neutral: 'bg-white/10 text-emerald-100/85 ring-1 ring-white/15',
};

const TONE_AMOUNT_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'text-emerald-300',
  amber: 'text-amber-300',
  crimson: 'text-red-300',
  neutral: 'text-white',
};

export function HeroLedgerShowcase({
  isAuthenticated,
}: HeroLedgerShowcaseProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const hero = MARKETING_CONTENT[locale].hero;
  const guideHref = MARKETING_CONTENT[locale].guideSection.primaryPdfHref;

  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentStep = hero.demoSteps[activeIndex] ?? hero.demoSteps[0]!;

  return (
    <section className="border-b border-border/80 bg-background">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
        {/* Plain-Spoken Hero Copy */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-brand" />
            <span>{hero.badge}</span>
          </div>

          <div className="space-y-4">
            <h1
              className={cn(
                'font-display font-bold tracking-tight text-foreground',
                isArabic
                  ? 'text-3xl leading-[1.35] sm:text-4xl lg:text-[2.6rem]'
                  : 'text-3xl leading-[1.15] sm:text-4xl lg:text-[2.75rem]',
              )}
            >
              {hero.headline}
            </h1>
            <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground">
              {hero.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              asChild
              size="lg"
              className="h-11 bg-brand px-6 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
            >
              <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                {isAuthenticated ? hero.primaryCtaAuth : hero.primaryCtaGuest}
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 gap-2 px-5 text-sm font-medium"
            >
              <a href={guideHref} download>
                <Download className="h-4 w-4 text-brand" />
                <span>{hero.secondaryCtaPdf}</span>
              </a>
            </Button>
          </div>
        </div>

        {/* Simple 3-Step Interactive Preview */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0A1E1A] p-5 text-white shadow-xl sm:p-6">
            <p className="text-xs font-medium text-emerald-200/80">
              {hero.demoTitle}
            </p>

            {/* 3 Simple Step Tabs */}
            <div
              role="tablist"
              aria-label={hero.demoTitle}
              className="mt-3 grid grid-cols-3 gap-2"
            >
              {hero.demoSteps.map((step, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                      isActive
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-emerald-100/70 hover:bg-white/[0.06]',
                    )}
                  >
                    <span className="block text-[11px] font-bold text-emerald-300 tabular-nums">
                      {step.stepNumber}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold">
                      {step.tabLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Example Card */}
            <div className="mt-4 rounded-xl border border-white/10 bg-[#0F2D27]/75 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-100/80">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                  {currentStep.propertyLabel}
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {currentStep.unitCode}
                </span>
              </div>

              <p className="mt-3 font-display text-sm font-bold text-white sm:text-base">
                {currentStep.headline}
              </p>

              <div className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0A1E1A]/80">
                {currentStep.rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-3"
                  >
                    <span className="text-xs font-medium text-emerald-50 sm:text-sm">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'font-display text-sm font-bold tabular-nums',
                          TONE_AMOUNT_CLASSES[row.tone],
                        )}
                      >
                        {row.amount}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          TONE_BADGE_CLASSES[row.tone],
                        )}
                      >
                        {row.statusLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
