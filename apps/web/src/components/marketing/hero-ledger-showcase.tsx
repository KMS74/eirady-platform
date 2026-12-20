'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  FileSignature,
  RotateCcw,
  ShieldCheck,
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

interface HeroStageMetrics {
  expected: string;
  collected: string;
  overdue: string;
  net: string;
  collectedPct: number;
  overduePct: number;
  expensePct: number;
}

const STAGE_METRICS: Record<
  SupportedLocale,
  Record<LedgerDemoStep['id'], HeroStageMetrics>
> = {
  ar: {
    lease: {
      expected: '16,000 ج.م',
      collected: '0 ج.م',
      overdue: '4,000 ج.م',
      net: '0 ج.م',
      collectedPct: 8,
      overduePct: 28,
      expensePct: 0,
    },
    payment: {
      expected: '16,000 ج.م',
      collected: '20,000 ج.م',
      overdue: '0 ج.م',
      net: '20,000 ج.م',
      collectedPct: 100,
      overduePct: 0,
      expensePct: 0,
    },
    cashflow: {
      expected: '16,000 ج.م',
      collected: '20,000 ج.م',
      overdue: '0 ج.م',
      net: '18,550 ج.م',
      collectedPct: 92,
      overduePct: 0,
      expensePct: 8,
    },
  },
  en: {
    lease: {
      expected: '16,000 EGP',
      collected: '0 EGP',
      overdue: '4,000 EGP',
      net: '0 EGP',
      collectedPct: 8,
      overduePct: 28,
      expensePct: 0,
    },
    payment: {
      expected: '16,000 EGP',
      collected: '20,000 EGP',
      overdue: '0 EGP',
      net: '20,000 EGP',
      collectedPct: 100,
      overduePct: 0,
      expensePct: 0,
    },
    cashflow: {
      expected: '16,000 EGP',
      collected: '20,000 EGP',
      overdue: '0 EGP',
      net: '18,550 EGP',
      collectedPct: 92,
      overduePct: 0,
      expensePct: 8,
    },
  },
};

const TONE_BADGE_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25',
  crimson: 'bg-red-500/15 text-red-300 ring-1 ring-red-400/25',
  neutral: 'bg-white/10 text-emerald-50 ring-1 ring-white/15',
};

const TONE_DOT_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  crimson: 'bg-red-400',
  neutral: 'bg-emerald-200/70',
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
  const metrics = STAGE_METRICS[locale][currentStep.id];

  const handleAdvance = () => {
    setActiveIndex((prev) => (prev + 1) % totalSteps);
  };

  const kpiLabels = isArabic
    ? {
        expected: 'المستحق',
        collected: 'المحصّل',
        overdue: 'المتأخر',
        net: 'صافي الربح',
        flowLabel: 'التدفق النقدي الحي للوحدة',
        exploreLabel: 'استكشف كيف يعمل إيرادي',
        facts: ['تجربة Pro مجانية 14 يوماً', 'بدون بطاقة بنكية', 'مجاني حتى 3 وحدات'],
      }
    : {
        expected: 'Expected',
        collected: 'Collected',
        overdue: 'Overdue',
        net: 'Net Profit',
        flowLabel: 'Live unit cash-flow pulse',
        exploreLabel: 'See how Eirady works',
        facts: ['14-day free Pro trial', 'No credit card required', 'Free forever up to 3 units'],
      };

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-background">
      {/* Subtle architectural ledger grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--foreground)/0.03)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.03)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_15%,#000_35%,transparent_100%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Start Column: Editorial Value Proposition (No generic eyebrow pill) */}
        <div className="min-w-0 space-y-7 lg:col-span-5">
          <div className="space-y-4">
            <h1
              className={cn(
                'font-display font-bold tracking-tight text-foreground',
                isArabic
                  ? 'text-3xl leading-[1.32] sm:text-4xl lg:text-[2.65rem]'
                  : 'text-3xl leading-[1.08] sm:text-[2.5rem] lg:text-[2.85rem]',
              )}
            >
              {hero.headline}
            </h1>
            <p className="max-w-[50ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              {hero.subheadline}
            </p>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              render={
                <Link href={isAuthenticated ? '/dashboard' : '/register'} />
              }
              nativeButton={false}
              size="lg"
              className="h-12 gap-2 px-6 text-sm font-semibold"
            >
              <span>
                {isAuthenticated ? hero.primaryCtaAuth : hero.primaryCtaGuest}
              </span>
              <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              render={<a href="#how-it-works" />}
              nativeButton={false}
              variant="outline"
              size="lg"
              className="h-12 gap-2 px-5 text-sm font-medium"
            >
              <span>{kpiLabels.exploreLabel}</span>
              <ArrowDown
                className="h-4 w-4 text-brand"
                aria-hidden="true"
              />
            </Button>
          </div>

          {/* Quiet factual trust strip */}
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-5 text-xs font-medium text-muted-foreground">
            {kpiLabels.facts.map((fact) => (
              <li key={fact} className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* End Column: Interactive Nile Spruce Eirady Command Deck */}
        <div className="relative min-w-0 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-linear-to-tr from-emerald-500/14 via-transparent to-teal-500/10 blur-2xl dark:from-emerald-500/18 dark:to-emerald-400/8"
          />

          <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0F2D27] text-white shadow-[0_28px_70px_-18px_rgba(9,24,21,0.48)] dark:shadow-[0_28px_72px_-18px_rgba(0,0,0,0.75)]">
            {/* Command Deck Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#091815]/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                <p className="truncate text-xs font-semibold text-emerald-50">
                  {hero.demoTitle}
                </p>
              </div>
              <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                {activeIndex + 1} / {totalSteps}
              </span>
            </div>

            <div className="space-y-4 p-4 sm:p-6">
              {/* Interactive 3-Step Switcher */}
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
                        'rounded-xl border px-2.5 py-2.5 text-start transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400 sm:px-3.5',
                        isActive
                          ? 'border-emerald-400/60 bg-emerald-400/14 text-white'
                          : 'border-white/10 bg-[#091815]/55 text-emerald-100/75 hover:border-white/20 hover:text-white',
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-bold tabular-nums',
                            isActive
                              ? 'bg-emerald-400 text-[#062019]'
                              : isCompleted
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : 'bg-white/10 text-emerald-100/80',
                          )}
                        >
                          {isCompleted ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            step.stepNumber
                          )}
                        </span>
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive
                              ? 'text-emerald-300'
                              : 'text-emerald-200/50',
                          )}
                        />
                      </div>
                      <span className="mt-2 block truncate text-[11px] font-semibold sm:text-xs">
                        {step.tabLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live 4-KPI Strip (Updates dynamically with selected stage) */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#091815]/75 px-3 py-2.5">
                  <p className="text-[11px] text-emerald-100/65">
                    {kpiLabels.expected}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums sm:text-sm">
                    {metrics.expected}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-400/20 bg-[#091815]/75 px-3 py-2.5">
                  <p className="text-[11px] text-emerald-200/75">
                    {kpiLabels.collected}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-emerald-300 tabular-nums sm:text-sm">
                    {metrics.collected}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#091815]/75 px-3 py-2.5">
                  <p className="text-[11px] text-emerald-100/65">
                    {kpiLabels.overdue}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 font-mono text-xs font-bold tabular-nums sm:text-sm',
                      metrics.overduePct > 0
                        ? 'text-red-300'
                        : 'text-emerald-200/60',
                    )}
                  >
                    {metrics.overdue}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2.5">
                  <p className="text-[11px] text-emerald-200">
                    {kpiLabels.net}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-emerald-300 tabular-nums sm:text-sm">
                    {metrics.net}
                  </p>
                </div>
              </div>

              {/* Active Step Ledger Panel + Live Proportion Bar */}
              <div className="rounded-xl border border-white/10 bg-[#091815]/85 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-white">
                    <Building2
                      className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                    <span className="truncate">{currentStep.propertyLabel}</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                    {currentStep.unitCode}
                  </span>
                </div>

                <p className="mt-2.5 font-display text-sm font-bold leading-snug text-white sm:text-base">
                  {currentStep.headline}
                </p>

                {/* Live Visual Cash-Flow Proportion Bar */}
                <div className="mt-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-emerald-100/65">
                    <span>{kpiLabels.flowLabel}</span>
                    <span className="font-mono tabular-nums text-emerald-300">
                      {metrics.collectedPct}%
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-emerald-400 transition-[width] duration-300 ease-out"
                      style={{ width: `${metrics.collectedPct}%` }}
                    />
                    {metrics.expensePct > 0 ? (
                      <div
                        className="h-full bg-amber-400 transition-[width] duration-300 ease-out"
                        style={{ width: `${metrics.expensePct}%` }}
                      />
                    ) : null}
                    {metrics.overduePct > 0 ? (
                      <div
                        className="h-full bg-red-400 transition-[width] duration-300 ease-out"
                        style={{ width: `${metrics.overduePct}%` }}
                      />
                    ) : null}
                  </div>
                </div>

                {/* Structured Ledger Rows */}
                <div className="mt-4 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0C211D]/80">
                  {currentStep.rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex flex-col items-start gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3.5"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-emerald-50 sm:text-sm">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'h-2 w-2 shrink-0 rounded-full',
                            TONE_DOT_CLASSES[row.tone],
                          )}
                        />
                        <span className="break-words sm:truncate">
                          {row.label}
                        </span>
                      </span>
                      <div className="flex w-full shrink-0 items-center justify-between gap-2.5 ps-4 sm:w-auto sm:justify-end sm:ps-0">
                        <span
                          className={cn(
                            'font-mono text-xs font-bold tabular-nums sm:text-sm',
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

                {/* Step Progression Bar */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {hero.demoSteps.map((step, idx) => (
                      <span
                        key={step.id}
                        className={cn(
                          'h-1.5 rounded-full transition-[width,background-color] duration-200',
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/16 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    {isLastStep ? (
                      <>
                        <RotateCcw
                          className="h-3.5 w-3.5 text-emerald-300"
                          aria-hidden="true"
                        />
                        <span>{hero.demoRestartLabel}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {hero.demoNextStepLabel}: {nextStep.tabLabel}
                        </span>
                        <DirectionalArrow
                          className="h-3.5 w-3.5 text-emerald-300"
                          aria-hidden="true"
                        />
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
