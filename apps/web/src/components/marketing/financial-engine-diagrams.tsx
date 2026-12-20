'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  GitBranch,
  History,
  Lock,
  Wallet,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

type EngineTabKey = 'split' | 'deposits' | 'corrections';

const PRESET_AMOUNTS = [10000, 16000, 22000] as const;
const OVERDUE_MARCH = 4000;
const CURRENT_APRIL = 12000;

function formatAmount(amount: number, locale: SupportedLocale): string {
  const formatted = new Intl.NumberFormat(
    locale === 'ar' ? 'en-US' : 'en-US',
  ).format(amount);
  return locale === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
}

const ALLOCATION_TONE: Record<'crimson' | 'emerald' | 'amber', string> = {
  crimson:
    'border-red-500/30 bg-red-500/[0.05] text-red-700 dark:text-red-300',
  emerald:
    'border-emerald-500/30 bg-emerald-500/[0.05] text-emerald-700 dark:text-emerald-300',
  amber:
    'border-amber-500/30 bg-amber-500/[0.05] text-amber-800 dark:text-amber-300',
};

export function FinancialEngineDiagrams() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = MARKETING_CONTENT[locale].engine;
  const FlowArrow = isArabic ? ArrowLeft : ArrowRight;

  const [activeTab, setActiveTab] = React.useState<EngineTabKey>('split');
  const [incomingAmount, setIncomingAmount] = React.useState<number>(22000);

  // Live FIFO math: Overdue March (4,000) -> Current April (12,000) -> Advance Credit
  const marchApplied = Math.min(incomingAmount, OVERDUE_MARCH);
  const afterMarch = incomingAmount - marchApplied;
  const aprilApplied = Math.min(afterMarch, CURRENT_APRIL);
  const aprilRemaining = CURRENT_APRIL - aprilApplied;
  const advanceCredit = Math.max(0, afterMarch - aprilApplied);

  const tabs: readonly {
    key: EngineTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'split', label: copy.tabs.split.label, icon: GitBranch },
    { key: 'deposits', label: copy.tabs.deposits.label, icon: Lock },
    { key: 'corrections', label: copy.tabs.corrections.label, icon: History },
  ];

  const liveAllocations = [
    {
      period: isArabic ? 'متبقي قسط مارس (أقدم متأخر — 4,000)' : 'March Arrears (Oldest — 4,000)',
      applied: marchApplied,
      pct: Math.round((marchApplied / OVERDUE_MARCH) * 100),
      badge: isArabic ? 'تم الإغلاق' : 'Closed',
      tone: 'emerald' as const,
    },
    {
      period: isArabic ? 'قسط أبريل الحالي (12,000)' : 'April Current Rent (12,000)',
      applied: aprilApplied,
      pct: Math.round((aprilApplied / CURRENT_APRIL) * 100),
      badge:
        aprilRemaining === 0
          ? isArabic
            ? 'مسدد بالكامل'
            : 'Paid in full'
          : isArabic
            ? `جزئي — متبقي ${formatAmount(aprilRemaining, locale)}`
            : `Partial — ${formatAmount(aprilRemaining, locale)} left`,
      tone: aprilRemaining === 0 ? ('emerald' as const) : ('amber' as const),
    },
    ...(advanceCredit > 0
      ? [
          {
            period: isArabic
              ? 'فائض محفوظ لقسط مايو القادم'
              : 'Saved as Advance Credit for May',
            applied: advanceCredit,
            pct: 100,
            badge: isArabic ? 'رصيد غير مخصص' : 'Unallocated Credit',
            tone: 'amber' as const,
          },
        ]
      : []),
  ];

  return (
    <section
      id="financial-engine"
      className="scroll-mt-20 border-b border-border/80 bg-card/35 py-14 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        {/* 3 Plain-Language Diagram Tabs */}
        <div
          role="tablist"
          aria-label={copy.title}
          className="mt-7 grid gap-2.5 sm:grid-cols-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-3 rounded-xl border px-4 py-3 text-start text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'border-brand bg-brand-subtle/70 text-foreground dark:bg-brand-subtle'
                    : 'border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    isActive
                      ? 'bg-brand text-brand-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Visual Lab Panel */}
        <div className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
          {activeTab === 'split' ? (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-2xl space-y-1">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {copy.tabs.split.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {copy.tabs.split.description}
                  </p>
                </div>

                {/* Interactive Payment Amount Simulator */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {isArabic
                      ? 'جرّب تغيير مبلغ الدفعة الواردة:'
                      : 'Try changing the incoming payment:'}
                  </p>
                  <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border bg-muted/45 p-1">
                    {PRESET_AMOUNTS.map((amt) => {
                      const selected = amt === incomingAmount;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setIncomingAmount(amt)}
                          className={cn(
                            'rounded-lg px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                            selected
                              ? 'bg-brand text-brand-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {formatAmount(amt, locale)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid items-center gap-5 lg:grid-cols-12">
                <div className="rounded-xl border border-emerald-400/20 bg-[#0F2D27] p-5 text-white lg:col-span-4">
                  <div className="flex items-center gap-2 text-xs text-emerald-300">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.tabs.split.incomingLabel}</span>
                  </div>
                  <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                    {formatAmount(incomingAmount, locale)}
                  </p>
                  <p className="mt-2 text-xs text-emerald-100/75">
                    {isArabic
                      ? 'إجمالي المستحق على الوحدة: 16,000 ج.م'
                      : 'Total currently due on unit: 16,000 EGP'}
                  </p>
                </div>

                <div className="flex items-center justify-center lg:col-span-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-subtle text-brand">
                    <FlowArrow
                      className="hidden h-4 w-4 lg:block"
                      aria-hidden="true"
                    />
                    <ArrowDown
                      className="h-4 w-4 lg:hidden"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="space-y-3 lg:col-span-7">
                  {liveAllocations.map((alloc) => (
                    <div
                      key={alloc.period}
                      className={cn(
                        'space-y-2 rounded-xl border px-4 py-3.5',
                        ALLOCATION_TONE[alloc.tone],
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {alloc.period}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                            {formatAmount(alloc.applied, locale)}
                          </span>
                          <span className="rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-semibold">
                            {alloc.badge}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                        <div
                          className={cn(
                            'h-full rounded-full transition-[width] duration-300 ease-out',
                            alloc.tone === 'emerald'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500',
                          )}
                          style={{ width: `${alloc.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'deposits' ? (
            <div className="space-y-6">
              <div className="max-w-2xl space-y-1">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {copy.tabs.deposits.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {copy.tabs.deposits.description}
                </p>
              </div>

              <div className="grid items-stretch gap-5 md:grid-cols-11">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-5 md:col-span-5">
                  <h4 className="font-display text-sm font-bold text-foreground">
                    {copy.tabs.deposits.rentalLedgerTitle}
                  </h4>
                  <div className="mt-3 divide-y divide-border/70">
                    {copy.tabs.deposits.rentalLedgerItems.map((item, idx) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <span className="min-w-0 text-muted-foreground">
                          {item.label}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 whitespace-nowrap font-mono font-bold tabular-nums',
                            idx ===
                              copy.tabs.deposits.rentalLedgerItems.length - 1
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-foreground',
                          )}
                        >
                          {item.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Architectural Vault Isolation Divider */}
                <div className="flex items-center justify-center md:col-span-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/60 text-brand">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-5 md:col-span-5">
                  <h4 className="font-display text-sm font-bold text-foreground">
                    {copy.tabs.deposits.depositVaultTitle}
                  </h4>
                  <div className="mt-3 divide-y divide-border/70">
                    {copy.tabs.deposits.depositVaultItems.map((item, idx) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <span className="min-w-0 text-muted-foreground">
                          {item.label}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 whitespace-nowrap font-mono font-bold tabular-nums',
                            idx ===
                              copy.tabs.deposits.depositVaultItems.length - 1
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-foreground',
                          )}
                        >
                          {item.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'corrections' ? (
            <div className="space-y-6">
              <div className="max-w-2xl space-y-1">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {copy.tabs.corrections.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {copy.tabs.corrections.description}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {copy.tabs.corrections.steps.map((item) => (
                  <div
                    key={item.step}
                    className={cn(
                      'rounded-xl border p-5',
                      ALLOCATION_TONE[item.tone],
                    )}
                  >
                    <span className="font-mono text-xs font-bold tabular-nums">
                      0{item.step}
                    </span>
                    <h4 className="mt-2 font-display text-sm font-bold text-foreground">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
