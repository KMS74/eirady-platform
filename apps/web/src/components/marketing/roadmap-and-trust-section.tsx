'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  Building2,
  FileSignature,
  Gauge,
  MessageSquareText,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { MARKETING_CONTENT, type RoadmapPreviewItem } from '@/lib/content/marketing-content';

const ROADMAP_ICONS: Record<
  RoadmapPreviewItem['id'],
  React.ComponentType<{ className?: string }>
> = {
  reminders: MessageSquareText,
  contracts: FileSignature,
  portal: UserCheck,
  maintenance: Wrench,
  utilities: Gauge,
};

export function RoadmapAndTrustSection() {
  const locale = useLocale() as SupportedLocale;
  const copy = MARKETING_CONTENT[locale].roadmapSection;

  return (
    <section className="border-b border-border/80 bg-background py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6 lg:px-8">
        {/* Landlord Portfolio Segments */}
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.segmentsTitle}
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {copy.segments.map((seg) => (
              <article
                key={seg.title}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6"
              >
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-brand-subtle px-2.5 py-1 text-xs font-semibold text-brand tabular-nums">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>{seg.unitsRange}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {seg.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    “{seg.quote}”
                  </p>
                </div>
                <p className="mt-5 border-t border-border/70 pt-3 text-xs font-semibold text-brand">
                  {seg.recommendedTier}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Upcoming Product Roadmap Modules */}
        <div className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.subtitle}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {copy.items.map((item) => {
              const Icon = ROADMAP_ICONS[item.id];
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {copy.statusLabel}
                      </span>
                      <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                        {item.tierBadge}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-4 font-display text-sm font-bold text-foreground sm:text-base">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
