'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  Building2,
  CalendarClock,
  FileSpreadsheet,
  Receipt,
  Wallet,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import {
  MARKETING_CONTENT,
  type CapabilityItem,
} from '@/lib/content/marketing-content';

const ITEM_ICONS: Record<
  CapabilityItem['id'],
  React.ComponentType<{ className?: string }>
> = {
  portfolio: Building2,
  schedules: CalendarClock,
  payments: Wallet,
  expenses: Receipt,
};

export function CapabilitiesAndReportsSection() {
  const locale = useLocale() as SupportedLocale;
  const copy = MARKETING_CONTENT[locale].features;

  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-border/80 bg-card/40 py-14 sm:py-18"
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

        {/* Clean 4-Card Feature Grid */}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {copy.items.map((item) => {
            const Icon = ITEM_ICONS[item.id];
            return (
              <article
                key={item.id}
                className="flex items-start gap-4 rounded-2xl border border-border/80 bg-card p-6 shadow-sm transition-colors hover:border-brand/35"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Compact 6-Report Strip */}
        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-brand" />
              <h3 className="font-display text-base font-bold text-foreground">
                {copy.reportsHeading}
              </h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {copy.exportNote}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {copy.reportsList.map((report) => (
              <span
                key={report}
                className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs font-semibold text-foreground"
              >
                {report}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
