'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  FileSignature,
  Wallet,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import Image from 'next/image';
import {
  MARKETING_CONTENT,
  type LifecycleStage,
} from '@/lib/content/marketing-content';

const STAGE_ICONS: Record<
  LifecycleStage['id'],
  React.ComponentType<{ className?: string }>
> = {
  portfolio: Building2,
  lease: FileSignature,
  payments: Wallet,
  reports: BarChart3,
};

export function OperationalLifecycleDiagram() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = MARKETING_CONTENT[locale].lifecycle;
  const FlowArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <section
      id="how-it-works"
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

        {/* Clean Visual Diagram + 4-Step Flow */}
        <div className="mt-8 grid items-center gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-border bg-[#0E151D] shadow-xs lg:col-span-5">
            <Image
              src="/brand/hero-portfolio-blueprint.jpg"
              alt={copy.visualAlt}
              width={1280}
              height={720}
              className="h-auto w-full object-cover"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {copy.stages.map((stage, idx) => {
              const Icon = STAGE_ICONS[stage.id];
              return (
                <article
                  key={stage.id}
                  className="relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-5 shadow-xs transition-colors hover:border-brand/35"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-subtle text-brand">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-display text-xs font-bold text-muted-foreground tabular-nums">
                        {stage.step}
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-sm font-bold text-foreground sm:text-base">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {stage.description}
                    </p>
                  </div>

                  {idx < copy.stages.length - 1 ? (
                    <FlowArrow
                      aria-hidden
                      className="mt-3 h-4 w-4 text-brand/60 sm:hidden"
                    />
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
