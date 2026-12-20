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

  const tabs: readonly {
    key: EngineTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'split', label: copy.tabs.split.label, icon: GitBranch },
    { key: 'deposits', label: copy.tabs.deposits.label, icon: Lock },
    { key: 'corrections', label: copy.tabs.corrections.label, icon: History },
  ];

  return (
    <section
      id="financial-engine"
      className="scroll-mt-20 border-b border-border/80 bg-background py-14 sm:py-18"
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
                  <Icon className="h-4 w-4" />
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Clean Visual Diagram Panel */}
        <div className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-7">
          {activeTab === 'split' ? (
            <div className="space-y-6">
              <div className="max-w-2xl space-y-1">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {copy.tabs.split.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {copy.tabs.split.description}
                </p>
              </div>

              <div className="grid items-center gap-5 lg:grid-cols-12">
                <div className="rounded-xl border border-white/10 bg-[#0E151D] p-5 text-white shadow-xs lg:col-span-4">
                  <div className="flex items-center gap-2 text-xs text-emerald-400">
                    <Wallet className="h-4 w-4" />
                    <span>{copy.tabs.split.incomingLabel}</span>
                  </div>
                  <p className="mt-2.5 font-display text-2xl font-bold tabular-nums sm:text-3xl">
                    {copy.tabs.split.incomingAmount}
                  </p>
                </div>

                <div className="flex items-center justify-center lg:col-span-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-subtle text-brand">
                    <FlowArrow className="hidden h-4 w-4 lg:block" />
                    <ArrowDown className="h-4 w-4 lg:hidden" />
                  </div>
                </div>

                <div className="space-y-2.5 lg:col-span-7">
                  {copy.tabs.split.allocations.map((alloc) => (
                    <div
                      key={alloc.period}
                      className={cn(
                        'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3',
                        ALLOCATION_TONE[alloc.tone],
                      )}
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {alloc.period}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-sm font-bold text-foreground tabular-nums">
                          {alloc.amount}
                        </span>
                        <span className="rounded-full bg-background/85 px-2.5 py-0.5 text-[11px] font-semibold">
                          {alloc.badge}
                        </span>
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

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-4 sm:p-5">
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
                            'shrink-0 whitespace-nowrap font-display font-bold tabular-nums',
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

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4 sm:p-5">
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
                            'shrink-0 whitespace-nowrap font-display font-bold tabular-nums',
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
                      'rounded-xl border p-4',
                      ALLOCATION_TONE[item.tone],
                    )}
                  >
                    <span className="font-display text-xs font-bold tabular-nums">
                      {item.step}
                    </span>
                    <h4 className="mt-2 font-display text-sm font-bold text-foreground">
                      {item.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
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
