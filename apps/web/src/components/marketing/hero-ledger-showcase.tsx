'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { ArrowDown, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';
import {
  HeroEcosystemIllustration,
  type HeroIllustrationStage,
} from './eirady-illustrations';

export interface HeroLedgerShowcaseProps {
  isAuthenticated: boolean;
}

interface HeroStageTab {
  id: HeroIllustrationStage;
  num: string;
  label: string;
  caption: string;
}

const STAGE_TABS: Record<SupportedLocale, readonly HeroStageTab[]> = {
  ar: [
    {
      id: 'lease',
      num: '01',
      label: 'العقار والعقد',
      caption: 'تضيف العقارات والوحدات والعقود فيتولد جدول الأقساط الشهرية تلقائياً.',
    },
    {
      id: 'payment',
      num: '02',
      label: 'التحصيل والتأمين',
      caption: 'الدفعة تُوزّع على الأقدم أولاً، ومبلغ التأمين يبقى معزولاً في خزنته الخاصة.',
    },
    {
      id: 'cashflow',
      num: '03',
      label: 'صافي الربح',
      caption: 'إيراد الإيجار مطروحاً منه المصروفات يعطيك صافي ربحك الحقيقي لحظياً.',
    },
  ],
  en: [
    {
      id: 'lease',
      num: '01',
      label: 'Building & Lease',
      caption: 'Add properties, units, and leases — monthly rent schedules generate automatically.',
    },
    {
      id: 'payment',
      num: '02',
      label: 'Rent & Vault',
      caption: 'Payments split oldest-first automatically while security deposits stay strictly isolated.',
    },
    {
      id: 'cashflow',
      num: '03',
      label: 'Net Profit',
      caption: 'Collected rent minus property expenses reveals true net cash flow in real time.',
    },
  ],
};

export function HeroLedgerShowcase({
  isAuthenticated,
}: HeroLedgerShowcaseProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const hero = MARKETING_CONTENT[locale].hero;
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const stages = STAGE_TABS[locale];
  const [activeStage, setActiveStage] =
    React.useState<HeroIllustrationStage>('lease');
  const currentStage =
    stages.find((stage) => stage.id === activeStage) ?? stages[0]!;

  const uiCopy = isArabic
    ? {
        exploreLabel: 'كيف يعمل إيرادي؟',
        facts: ['تجربة Pro مجانية 14 يوماً', 'بدون بطاقة بنكية', 'مجاني حتى 3 وحدات'],
      }
    : {
        exploreLabel: 'See how it works',
        facts: ['14-day free Pro trial', 'No credit card required', 'Free up to 3 units'],
      };

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-background">
      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.06)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_25%,transparent_100%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Start Column: Focused Value Proposition */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <div className="space-y-4">
            <h1
              className={cn(
                'font-display font-bold tracking-tight text-foreground',
                isArabic
                  ? 'text-3xl leading-[1.32] sm:text-4xl lg:text-[2.6rem]'
                  : 'text-3xl leading-[1.08] sm:text-[2.5rem] lg:text-[2.85rem]',
              )}
            >
              {hero.headline}
            </h1>
            <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              {hero.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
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
              <span>{uiCopy.exploreLabel}</span>
              <ArrowDown className="h-4 w-4 text-brand" aria-hidden="true" />
            </Button>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-5 text-xs font-medium text-muted-foreground">
            {uiCopy.facts.map((fact) => (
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

        {/* End Column: Bespoke Architectural Ecosystem SVG + Minimal 3-Stage Highlight */}
        <div className="min-w-0 lg:col-span-7">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-[22px] shadow-[0_24px_60px_-24px_rgba(15,45,39,0.55)]">
              <HeroEcosystemIllustration
                activeStage={activeStage}
                locale={locale}
              />
            </div>

            {/* Quiet Interactive Stage Selector */}
            <div className="rounded-2xl border border-border/80 bg-card/85 p-3">
              <div
                role="tablist"
                aria-label={uiCopy.exploreLabel}
                className="flex flex-wrap gap-1.5 sm:grid sm:grid-cols-3"
              >
                {stages.map((stage) => {
                  const active = stage.id === activeStage;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveStage(stage.id)}
                      className={cn(
                        'flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
                        active
                          ? 'bg-brand text-brand-foreground shadow-xs'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">
                        {stage.num}
                      </span>
                      <span className="whitespace-nowrap">{stage.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 px-1 text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {currentStage.caption}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
