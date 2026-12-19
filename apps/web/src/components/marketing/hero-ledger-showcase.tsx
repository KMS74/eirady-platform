'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Building2, CreditCard } from 'lucide-react';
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
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25',
  crimson: 'bg-red-500/15 text-red-300 ring-1 ring-red-400/25',
  neutral: 'bg-white/10 text-slate-200 ring-1 ring-white/15',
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

  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentStep = hero.demoSteps[activeIndex] ?? hero.demoSteps[0]!;

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-background">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-22">
        {/* Plain-Spoken Hero Copy */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <span className="h-2 w-2 rounded-full bg-brand" />
            <span>{hero.badge}</span>
          </div>

          <div className="space-y-4">
            <h1
              className={cn(
                'font-display font-bold tracking-tight text-foreground',
                isArabic
                  ? 'text-3xl leading-[1.35] sm:text-4xl lg:text-[2.65rem]'
                  : 'text-3xl leading-[1.12] sm:text-4xl lg:text-[2.85rem]',
              )}
            >
              {hero.headline}
            </h1>
            <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              {hero.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              asChild
              size="lg"
              className="h-11 px-6 text-sm font-semibold"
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
              <Link href="/pricing">
                <CreditCard className="h-4 w-4 text-brand" />
                <span>{hero.secondaryCtaPdf}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Interactive Ledger Preview Window */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0E151D] text-white shadow-2xl">
            {/* Subtle Window Top Bar */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              </div>
              <p className="truncate text-xs font-medium text-slate-300">
                {hero.demoTitle}
              </p>
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
            </div>

            <div className="p-5 sm:p-6">
              {/* 3 Simple Step Tabs */}
              <div
                role="tablist"
                aria-label={hero.demoTitle}
                className="grid grid-cols-3 gap-2"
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
                        'rounded-xl border px-3 py-2.5 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                        isActive
                          ? 'border-emerald-400/45 bg-emerald-500/12 text-white shadow-sm'
                          : 'border-white/[0.08] bg-white/[0.025] text-slate-300/80 hover:border-white/15 hover:bg-white/[0.05] hover:text-white',
                      )}
                    >
                      <span className="block text-[11px] font-bold text-emerald-400 tabular-nums">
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
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141D28] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                    {currentStep.propertyLabel}
                  </span>
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                    {currentStep.unitCode}
                  </span>
                </div>

                <p className="mt-3 font-display text-sm font-bold text-white sm:text-base">
                  {currentStep.headline}
                </p>

                <div className="mt-4 divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#0C1219]">
                  {currentStep.rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 px-3.5 py-3"
                    >
                      <span className="text-xs font-medium text-slate-200 sm:text-sm">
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
      </div>
    </section>
  );
}
