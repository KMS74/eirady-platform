'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { ArrowDown, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import {
  AmbientParallaxOrb,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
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

const AUTO_CYCLE_MS = 4800;
const STAGE_ORDER: readonly HeroIllustrationStage[] = [
  'lease',
  'payment',
  'cashflow',
];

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
  const [isPaused, setIsPaused] = React.useState(false);

  React.useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveStage((prev) => {
        const idx = STAGE_ORDER.indexOf(prev);
        return STAGE_ORDER[(idx + 1) % STAGE_ORDER.length]!;
      });
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const { scrollY } = useScroll();
  const showcaseParallax = useSpring(useTransform(scrollY, [0, 700], [0, -24]), {
    stiffness: 140,
    damping: 26,
  });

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
      {/* Ambient scroll-parallax emerald & teal glow orbs */}
      <AmbientParallaxOrb
        offset={54}
        className="-top-24 start-[8%] h-72 w-72 bg-emerald-400/14 dark:bg-emerald-500/16"
      />
      <AmbientParallaxOrb
        offset={-40}
        className="end-[4%] top-12 h-80 w-80 bg-teal-400/10 dark:bg-teal-500/12"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Start Column: Focused Value Proposition */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <MotionReveal immediate y={16} duration={0.55} className="space-y-4">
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
          </MotionReveal>

          <MotionReveal
            immediate
            delay={0.1}
            y={14}
            duration={0.5}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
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
          </MotionReveal>

          <MotionReveal immediate delay={0.18} y={12} duration={0.48}>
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
          </MotionReveal>
        </div>

        {/* End Column: Bespoke Architectural Ecosystem SVG + Auto-Cycling 3-Stage Highlight */}
        <MotionReveal
          immediate
          delay={0.12}
          y={22}
          duration={0.62}
          className="min-w-0 lg:col-span-7"
        >
          <motion.div
            style={{ y: showcaseParallax }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="space-y-3 will-change-transform"
          >
            <motion.div
              whileHover={{ scale: 1.008 }}
              transition={EIRADY_SPRING}
              className="overflow-hidden rounded-[22px] shadow-[0_24px_60px_-24px_rgba(15,45,39,0.55)]"
            >
              <HeroEcosystemIllustration
                activeStage={activeStage}
                locale={locale}
              />
            </motion.div>

            {/* Interactive Auto-Cycling Stage Selector */}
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
                      onClick={() => {
                        setActiveStage(stage.id);
                        setIsPaused(true);
                      }}
                      className={cn(
                        'relative flex flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-xl px-3 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
                        active
                          ? 'text-brand-foreground'
                          : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="hero-stage-pill"
                          transition={EIRADY_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl bg-brand shadow-xs"
                        />
                      ) : null}
                      {active && !isPaused ? (
                        <motion.span
                          key={`progress-${stage.id}`}
                          aria-hidden="true"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: AUTO_CYCLE_MS / 1000,
                            ease: 'linear',
                          }}
                          className="pointer-events-none absolute inset-x-2 bottom-0.5 z-10 h-[2px] origin-left rounded-full bg-white/65 rtl:origin-right"
                        />
                      ) : null}
                      <span className="relative z-10 font-mono text-[11px] opacity-80 tabular-nums">
                        {stage.num}
                      </span>
                      <span className="relative z-10 whitespace-nowrap">
                        {stage.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 min-h-[2.5rem] px-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={currentStage.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: EIRADY_EASE }}
                    className="text-center text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    {currentStage.caption}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </MotionReveal>
      </div>
    </section>
  );
}
