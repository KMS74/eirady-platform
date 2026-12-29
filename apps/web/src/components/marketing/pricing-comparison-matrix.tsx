'use client';

import * as React from 'react';
import { PLAN_CODES, PlanCode, type SupportedLocale } from '@eirady/shared';
import { Check, Minus } from 'lucide-react';
import { useLocale } from 'next-intl';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';
import { cn } from '@/lib/utils';

export function PricingComparisonMatrix() {
  const locale = useLocale() as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  const [mobilePlan, setMobilePlan] = React.useState<PlanCode>(PlanCode.PRO);

  return (
    <div className="space-y-4">
      {/* Mobile Interactive Plan Switcher (< md) — Zero Horizontal Scroll */}
      <div className="space-y-4 md:hidden">
        <div
          role="tablist"
          aria-label={copy.comparisonTitle}
          className="glass-subtle sticky top-16 z-20 grid grid-cols-4 gap-1 rounded-xl p-1"
        >
          {PLAN_CODES.map((code) => {
            const active = mobilePlan === code;
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobilePlan(code)}
                className={cn(
                  'min-h-9 truncate rounded-lg px-1.5 py-1.5 text-center text-[11px] font-semibold transition-colors sm:px-2 sm:text-xs',
                  active
                    ? 'bg-brand text-brand-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {code === PlanCode.FREE
                  ? copy.plans.FREE.name
                  : code === PlanCode.STARTER
                    ? 'Starter'
                    : code === PlanCode.PRO
                      ? 'Pro'
                      : 'Business'}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {copy.comparisonGroups.map((group) => (
            <div
              key={group.title}
              className="glass-panel overflow-hidden rounded-2xl"
            >
              <div className="border-b border-border/80 bg-muted/45 px-4 py-3 text-xs font-bold text-foreground">
                {group.title}
              </div>
              <div className="divide-y divide-border/60">
                {group.rows.map((row) => {
                  const val = row.values[mobilePlan];
                  return (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium leading-snug text-foreground">
                          {row.label}
                        </p>
                        {row.roadmap ? (
                          <span className="inline-block rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            {copy.roadmapBadge}
                          </span>
                        ) : null}
                      </div>
                      <div className="shrink-0 text-end tabular-nums">
                        {typeof val === 'boolean' ? (
                          val ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand/12 text-brand">
                              <Check aria-label="Included" className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <Minus
                              aria-label="Not included"
                              className="h-4 w-4 text-muted-foreground/45"
                            />
                          )
                        ) : (
                          <span className="rounded-md bg-muted/60 px-2 py-1 font-semibold text-foreground">
                            {val}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tablet & Desktop 5-Column Comparison Matrix (md+) */}
      <div className="glass-panel hidden overflow-hidden rounded-2xl md:block">
        <div className="table-scrollbar overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="sticky start-0 z-10 w-[38%] bg-card/95 px-5 py-4 text-start font-display text-xs font-bold text-foreground backdrop-blur-md sm:text-sm">
                  {copy.comparisonTitle}
                </th>
                {PLAN_CODES.map((code) => {
                  const isPro = code === PlanCode.PRO;
                  return (
                    <th
                      key={code}
                      className={cn(
                        'px-4 py-4 text-center font-display text-xs font-bold sm:text-sm',
                        isPro
                          ? 'bg-brand/[0.08] text-brand dark:bg-emerald-400/10 dark:text-emerald-300'
                          : 'text-foreground',
                      )}
                    >
                      {copy.plans[code].name}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {copy.comparisonGroups.map((group) => (
                <React.Fragment key={group.title}>
                  <tr className="border-y border-border/80 bg-muted/35">
                    <td
                      colSpan={5}
                      className="px-5 py-2.5 text-xs font-bold text-foreground"
                    >
                      {group.title}
                    </td>
                  </tr>
                  {group.rows.map((row) => (
                    <tr
                      key={row.label}
                      className="border-b border-border/60 transition-colors last:border-b-0 hover:bg-brand/[0.03]"
                    >
                      <td className="sticky start-0 z-10 bg-card/95 px-5 py-3.5 text-xs font-medium text-foreground backdrop-blur-md sm:text-sm">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <span>{row.label}</span>
                          {row.roadmap ? (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                              {copy.roadmapBadge}
                            </span>
                          ) : null}
                        </span>
                      </td>
                      {PLAN_CODES.map((code) => {
                        const val = row.values[code];
                        const isPro = code === PlanCode.PRO;
                        return (
                          <td
                            key={code}
                            className={cn(
                              'px-4 py-3.5 text-center text-xs tabular-nums',
                              isPro &&
                                'bg-brand/[0.04] dark:bg-emerald-400/[0.045]',
                            )}
                          >
                            {typeof val === 'boolean' ? (
                              val ? (
                                <Check
                                  aria-label="Included"
                                  className="mx-auto h-4 w-4 text-brand"
                                />
                              ) : (
                                <Minus
                                  aria-label="Not included"
                                  className="mx-auto h-4 w-4 text-muted-foreground/45"
                                />
                              )
                            ) : (
                              <span className="font-semibold text-foreground">
                                {val}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
