'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  FileSignature,
  RotateCcw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  MARKETING_CONTENT,
  type LedgerDemoStep,
} from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

export interface HeroLedgerShowcaseProps {
  isAuthenticated: boolean;
}

const STEP_ICONS: Record<
  LedgerDemoStep['id'],
  React.ComponentType<{ className?: string }>
> = {
  lease: FileSignature,
  payment: Wallet,
  cashflow: TrendingUp,
};

const TONE_BADGE_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25',
  crimson: 'bg-red-500/15 text-red-300 ring-1 ring-red-400/25',
  neutral: 'bg-white/10 text-slate-200 ring-1 ring-white/15',
};

const TONE_DOT_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  crimson: 'bg-red-400',
  neutral: 'bg-slate-400',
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
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const [activeIndex, setActiveIndex] = React.useState(0);
  const totalSteps = hero.demoSteps.length;
  const currentStep = hero.demoSteps[activeIndex] ?? hero.demoSteps[0]!;
  const isLastStep = activeIndex === totalSteps - 1;
  const nextStep = hero.demoSteps[(activeIndex + 1) % totalSteps]!;

  const handleAdvance = () => {
    setActiveIndex((prev) => (prev + 1) % totalSteps);
  };

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-background">
      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_40%,transparent_100%)] dark:bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-22">
        {/* Left: Clear, Confident Value Proposition */}
        <div className="space-y-7 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand-subtle/70 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm dark:bg-brand/15 dark:text-emerald-200">
            <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
            <span>{hero.badge}</span>
          </div>

          <div className="space-y-4">
            <h1
              className={cn(
                'font-display font-bold tracking-tight text-foreground',
                isArabic
                  ? 'text-3xl leading-[1.32] sm:text-4xl lg:text-[2.75rem]'
                  : 'text-3xl leading-[1.1] sm:text-[2.5rem] lg:text-[3rem]',
              )}
            >
              {hero.headline}
            </h1>
            <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              {hero.subheadline}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 gap-2 px-6 text-sm font-semibold"
            >
              <Link href={isAuthenticated ? '/dashboard' : '/register'}>
                <span>
                  {isAuthenticated
                    ? hero.primaryCtaAuth
                    : hero.primaryCtaGuest}
                </span>
                <DirectionalArrow className="h-4 w-4" />
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 gap-2 px-5 text-sm font-medium"
            >
              <Link href="/pricing">
                <CreditCard className="h-4 w-4 text-brand" />
                <span>{hero.secondaryCtaPdf}</span>
              </Link>
            </Button>
          </div>

          {/* Crisp Trust & Clarity Highlights */}
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-border/70 pt-5 text-xs font-medium text-muted-foreground sm:text-[13px]">
            {hero.trustHighlights.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand/12 text-brand">
                  <Check className="h-3 w-3" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Interactive 3-Step Product Preview Window */}
        <div className="relative lg:col-span-6">
          {/* Soft ambient halo behind showcase window */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-emerald-500/12 via-transparent to-teal-500/10 blur-2xl dark:from-emerald-500/15 dark:to-sky-500/10"
          />

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0E151D] text-white shadow-[0_24px_60px_-16px_rgba(15,23,42,0.35)] dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.7)]">
            {/* Subtle Window Top Bar */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              </div>
              <p className="truncate text-xs font-medium text-slate-300">
                {hero.demoTitle}
              </p>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 tabular-nums">
                {activeIndex + 1} / {totalSteps}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              {/* Interactive 3-Step Tabs with Icons */}
              <div
                role="tablist"
                aria-label={hero.demoTitle}
                className="grid grid-cols-3 gap-2"
              >
                {hero.demoSteps.map((step, idx) => {
                  const Icon = STEP_ICONS[step.id];
                  const isActive = idx === activeIndex;
                  const isCompleted = idx < activeIndex;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        'group rounded-xl border px-3 py-2.5 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                        isActive
                          ? 'border-emerald-400/50 bg-emerald-500/12 text-white shadow-sm'
                          : 'border-white/[0.08] bg-white/[0.025] text-slate-300/80 hover:border-white/15 hover:bg-white/[0.05] hover:text-white',
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold tabular-nums',
                            isActive
                              ? 'bg-emerald-400 text-slate-950'
                              : isCompleted
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/10 text-slate-300',
                          )}
                        >
                          {isCompleted ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            step.stepNumber
                          )}
                        </span>
                        <Icon
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-emerald-400' : 'text-slate-400',
                          )}
                        />
                      </div>
                      <span className="mt-2 block truncate text-xs font-semibold">
                        {step.tabLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Card */}
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141D28] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                    {currentStep.propertyLabel}
                  </span>
                  <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                    {currentStep.unitCode}
                  </span>
                </div>

                <p className="mt-3 font-display text-sm font-bold leading-snug text-white sm:text-base">
                  {currentStep.headline}
                </p>

                <div className="mt-4 divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#0C1219]">
                  {currentStep.rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 px-3.5 py-3"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-slate-200 sm:text-sm">
                        <span
                          aria-hidden
                          className={cn(
                            'h-2 w-2 shrink-0 rounded-full',
                            TONE_DOT_CLASSES[row.tone],
                          )}
                        />
                        <span className="truncate">{row.label}</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-2.5">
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

                {/* Interactive Step Progression Footer */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden>
                    {hero.demoSteps.map((step, idx) => (
                      <span
                        key={step.id}
                        className={cn(
                          'h-1.5 rounded-full transition-all',
                          idx === activeIndex
                            ? 'w-6 bg-emerald-400'
                            : 'w-1.5 bg-white/20',
                        )}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/[0.13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    {isLastStep ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{hero.demoRestartLabel}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {hero.demoNextStepLabel}: {nextStep.tabLabel}
                        </span>
                        <DirectionalArrow className="h-3.5 w-3.5 text-emerald-400" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
