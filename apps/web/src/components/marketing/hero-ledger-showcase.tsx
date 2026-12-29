'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import {
  AmbientParallaxOrb,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';
import type { HeroIllustrationStage } from './eirady-illustrations';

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
      caption: 'ضيف شققك وعقودك مرة واحدة، ومواعيد الإيجار الشهرية بتتجهز تلقائياً.',
    },
    {
      id: 'payment',
      num: '02',
      label: 'الدفع والتأمين',
      caption: 'الدفعة تسدّد الشهر الأقدم الأول تلقائياً، ومبلغ التأمين يفضل لوحده منفصل عن الإيجار.',
    },
    {
      id: 'cashflow',
      num: '03',
      label: 'صافي الربح',
      caption: 'الإيجار المحصّل ناقص المصاريف يوريك صافي ربحك الحقيقي أول بأول.',
    },
  ],
  en: [
    {
      id: 'lease',
      num: '01',
      label: 'Building & Lease',
      caption: 'Add your properties, units, and leases once — monthly rent dates are set up automatically.',
    },
    {
      id: 'payment',
      num: '02',
      label: 'Rent & Deposit',
      caption: 'Payments automatically cover the oldest unpaid month first while security deposits stay separate.',
    },
    {
      id: 'cashflow',
      num: '03',
      label: 'Net Profit',
      caption: 'Rent collected minus your expenses shows your real net profit at any moment.',
    },
  ],
};

const AUTO_CYCLE_MS = 5000;
const STAGE_ORDER: readonly HeroIllustrationStage[] = [
  'lease',
  'payment',
  'cashflow',
];

function HighCraftEcosystemCanvas({
  activeStage,
  locale,
}: {
  activeStage: HeroIllustrationStage;
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';
  const isLease = activeStage === 'lease';
  const isPayment = activeStage === 'payment';
  const isCashflow = activeStage === 'cashflow';

  const copy = isAr
    ? {
        building: 'الشقق والعقارات',
        unitsTag: '12 شقة • 3 أدوار',
        autoBadge: 'مواعيد إيجار تلقائية',
        core: 'إيرادي',
        coreSub: 'تنظيم تلقائي',
        rentTitle: 'مواعيد الإيجار والدفع',
        rentValue: '20,000 ج.م',
        rentBadge: 'متأخر + الشهر الحالي',
        vaultTitle: 'مبلغ التأمين (لوحده)',
        vaultValue: '12,000 ج.م',
        vaultBadge: 'منفصل عن الإيجار',
        profitTitle: 'صافي الربح الحقيقي',
        profitValue: '+18,550 ج.م',
        profitBadge: 'بعد المصاريف',
      }
    : {
        building: 'Properties & Units',
        unitsTag: '12 units • 3 floors',
        autoBadge: 'Auto Monthly Rent',
        core: 'Eirady',
        coreSub: 'Smart Engine',
        rentTitle: 'Rent & Payments',
        rentValue: '20,000 EGP',
        rentBadge: 'Late + Current',
        vaultTitle: 'Security Deposit',
        vaultValue: '12,000 EGP',
        vaultBadge: 'Separate from Rent',
        profitTitle: 'Real Net Profit',
        profitValue: '+18,550 EGP',
        profitBadge: 'After Expenses',
      };

  const textDir = isAr ? 'rtl' : 'ltr';

  return (
    <div
      dir="ltr"
      className="relative overflow-hidden px-4 py-6 sm:px-6 sm:py-8"
    >
      {/* Subtle architectural dot matrix & radial core spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(167,243,208,0.12)_1px,transparent_1px)] bg-size-[22px_22px] mask-[radial-gradient(ellipse_85%_80%_at_50%_50%,#000_35%,transparent_100%)]"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.55, 0.85, 0.55] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/18 blur-3xl"
      />

      {/* Desktop Animated SVG Energy Conduits Layer */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 320"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
      >
        {/* Left Building -> Center Core */}
        <path
          d="M 188 160 L 254 160"
          stroke="#34D399"
          strokeOpacity="0.22"
          strokeWidth="2"
        />
        <motion.path
          d="M 188 160 L 254 160"
          stroke="#34D399"
          strokeDasharray="6 6"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isLease ? 0.95 : 0.28,
            strokeWidth: isLease ? 2.6 : 1.5,
            strokeDashoffset: isLease ? [0, -24] : 0,
          }}
          transition={{
            strokeDashoffset: isLease
              ? { duration: 1.1, repeat: Infinity, ease: 'linear' }
              : { duration: 0.3 },
            strokeOpacity: { duration: 0.3 },
          }}
        />

        {/* Center Core -> Top Rent Card */}
        <path
          d="M 332 146 C 364 146, 366 64, 396 64"
          stroke="#34D399"
          strokeOpacity="0.18"
          strokeWidth="2"
        />
        <motion.path
          d="M 332 146 C 364 146, 366 64, 396 64"
          stroke="#34D399"
          strokeDasharray="6 6"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isPayment ? 0.95 : 0.25,
            strokeWidth: isPayment ? 2.6 : 1.5,
            strokeDashoffset: isPayment ? [0, -24] : 0,
          }}
          transition={{
            strokeDashoffset: isPayment
              ? { duration: 1.1, repeat: Infinity, ease: 'linear' }
              : { duration: 0.3 },
            strokeOpacity: { duration: 0.3 },
          }}
        />

        {/* Center Core -> Middle Deposit Vault (Amber) */}
        <path
          d="M 334 160 L 396 160"
          stroke="#F59E0B"
          strokeOpacity="0.22"
          strokeWidth="2"
        />
        <motion.path
          d="M 334 160 L 396 160"
          stroke="#FBBF24"
          strokeDasharray="5 5"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isPayment ? 0.95 : 0.32,
            strokeWidth: isPayment ? 2.6 : 1.5,
            strokeDashoffset: isPayment ? [0, -20] : 0,
          }}
          transition={{
            strokeDashoffset: isPayment
              ? { duration: 1.15, repeat: Infinity, ease: 'linear' }
              : { duration: 0.3 },
            strokeOpacity: { duration: 0.3 },
          }}
        />

        {/* Center Core -> Bottom Net Profit Card */}
        <path
          d="M 332 174 C 364 174, 366 256, 396 256"
          stroke="#34D399"
          strokeOpacity="0.18"
          strokeWidth="2"
        />
        <motion.path
          d="M 332 174 C 364 174, 366 256, 396 256"
          stroke="#34D399"
          strokeDasharray="6 6"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isCashflow ? 0.95 : 0.25,
            strokeWidth: isCashflow ? 2.6 : 1.5,
            strokeDashoffset: isCashflow ? [0, -24] : 0,
          }}
          transition={{
            strokeDashoffset: isCashflow
              ? { duration: 1.1, repeat: Infinity, ease: 'linear' }
              : { duration: 0.3 },
            strokeOpacity: { duration: 0.3 },
          }}
        />
      </svg>

      {/* 3-Column Glassmorphic Architecture Grid */}
      <div className="relative z-10 grid items-center gap-4 sm:grid-cols-[1.05fr_auto_1.28fr] sm:gap-5">
        {/* LEFT NODE: Architectural Building & Lease Card */}
        <motion.div
          animate={{
            scale: isLease ? 1.02 : 0.985,
            opacity: isLease ? 1 : 0.78,
          }}
          transition={EIRADY_SPRING}
          className={cn(
            'relative flex flex-col items-center rounded-2xl border p-4 text-center backdrop-blur-md transition-colors duration-300',
            isLease
              ? 'border-emerald-400/55 bg-emerald-950/65 shadow-[0_0_32px_-8px_rgba(52,211,153,0.35),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
              : 'border-white/10 bg-white/[0.035] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
          )}
        >
          {/* Crisp Architectural Building Graphic */}
          <div className="relative mb-3 flex items-center justify-center">
            <svg
              viewBox="0 0 112 114"
              className="h-24 w-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] sm:h-26 sm:w-26"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M 10 34 L 56 8 L 102 34"
                stroke="#F8FAFC"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="18"
                y="34"
                width="76"
                height="74"
                rx="8"
                fill="#0D2C25"
                stroke="#34D399"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              {/* Unit Windows */}
              <rect x="28" y="45" width="22" height="14" rx="3" fill="#10B981" />
              <rect x="62" y="45" width="22" height="14" rx="3" fill="#10B981" />
              <rect x="28" y="65" width="22" height="14" rx="3" fill="#10B981" />
              <rect x="62" y="65" width="22" height="14" rx="3" fill="#F59E0B" />
              <rect x="28" y="85" width="22" height="14" rx="3" fill="#34D399" fillOpacity="0.85" />
              <rect
                x="62"
                y="85"
                width="22"
                height="14"
                rx="3"
                fill="#071915"
                stroke="#94A3B8"
                strokeOpacity="0.45"
                strokeDasharray="3 2"
                strokeWidth="1.2"
              />
            </svg>
            {/* Floating Lease Verified Badge */}
            <span className="absolute -bottom-1 right-0 flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/50 bg-[#0B231D] text-emerald-300 shadow-lg">
              <FileCheck2 className="h-4 w-4" />
            </span>
          </div>

          <div dir={textDir} className="space-y-1.5">
            <p className="font-display text-sm font-bold text-white">
              {copy.building}
            </p>
            <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 tabular-nums">
              {copy.unitsTag}
            </span>
            <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-emerald-100/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>{copy.autoBadge}</span>
            </p>
          </div>
        </motion.div>

        {/* CENTER NODE: Eirady Ledger Core Hub */}
        <div className="flex flex-col items-center justify-center py-1">
          <div className="relative flex h-24 w-24 items-center justify-center sm:h-26 sm:w-26">
            {/* Concentric Rotating Dashed Orbital Ring (strokeDashoffset = 0 drift) */}
            <svg
              viewBox="0 0 104 104"
              className="pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="52"
                cy="52"
                r="50"
                fill="#091D18"
                stroke="#34D399"
                strokeOpacity="0.4"
                strokeWidth="1.25"
              />
              <motion.circle
                cx="52"
                cy="52"
                r="42"
                fill="#0F3028"
                stroke="#34D399"
                strokeOpacity="0.45"
                strokeWidth="1.25"
                strokeDasharray="4 4"
                animate={{ strokeDashoffset: [0, -64] }}
                transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center gap-1">
              <BrandLogoMark size="md" className="shadow-md" />
              <span className="font-display text-xs font-bold tracking-tight text-white">
                {copy.core}
              </span>
            </div>
          </div>

          <span
            dir={textDir}
            className="mt-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200/85"
          >
            {copy.coreSub}
          </span>
        </div>

        {/* RIGHT COLUMN: 3 High-Craft Fintech Metric Cards */}
        <div className="flex flex-col gap-2.5">
          {/* Card 1: Rent Schedule & FIFO Split */}
          <motion.div
            dir={textDir}
            animate={{
              scale: isPayment ? 1.02 : 0.99,
              opacity: isPayment ? 1 : 0.78,
            }}
            transition={EIRADY_SPRING}
            className={cn(
              'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
              isPayment
                ? 'border-emerald-400/55 bg-emerald-950/65 shadow-[0_0_26px_-8px_rgba(52,211,153,0.35),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
                : 'border-white/10 bg-white/[0.035] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]',
            )}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-emerald-200/85">
                  {copy.rentTitle}
                </p>
                <p className="font-mono text-sm font-bold text-white tabular-nums sm:text-[15px]">
                  {copy.rentValue}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <div className="flex h-1.5 flex-1 gap-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[30%] rounded-full bg-emerald-300" />
                <div className="h-full w-[58%] rounded-full bg-emerald-500" />
              </div>
              <span className="shrink-0 text-[10px] font-semibold text-emerald-300">
                {copy.rentBadge}
              </span>
            </div>
          </motion.div>

          {/* Card 2: Isolated Security Deposit Vault */}
          <motion.div
            dir={textDir}
            animate={{
              scale: isPayment ? 1.02 : 0.99,
              opacity: isPayment ? 1 : 0.82,
            }}
            transition={EIRADY_SPRING}
            className={cn(
              'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
              isPayment
                ? 'border-amber-400/55 bg-amber-950/35 shadow-[0_0_26px_-8px_rgba(251,191,36,0.28),inset_0_1px_0_0_rgba(255,255,255,0.1)]'
                : 'border-amber-400/20 bg-amber-950/15 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
            )}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/18 text-amber-300 ring-1 ring-amber-400/30">
                <Lock className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-amber-200/85">
                  {copy.vaultTitle}
                </p>
                <p className="font-mono text-sm font-bold text-white tabular-nums sm:text-[15px]">
                  {copy.vaultValue}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-dashed border-amber-400/30 pt-1.5">
              <span className="text-[10px] font-semibold text-amber-300">
                {copy.vaultBadge}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            </div>
          </motion.div>

          {/* Card 3: Real Net Profit */}
          <motion.div
            dir={textDir}
            animate={{
              scale: isCashflow ? 1.02 : 0.99,
              opacity: isCashflow ? 1 : 0.78,
            }}
            transition={EIRADY_SPRING}
            className={cn(
              'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
              isCashflow
                ? 'border-emerald-400/55 bg-emerald-950/65 shadow-[0_0_26px_-8px_rgba(52,211,153,0.35),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
                : 'border-white/10 bg-white/[0.035] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]',
            )}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                <TrendingUp className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-emerald-200/85">
                  {copy.profitTitle}
                </p>
                <p className="font-mono text-sm font-bold text-emerald-300 tabular-nums sm:text-[15px]">
                  {copy.profitValue}
                </p>
              </div>
            </div>
            {/* Crisp Gradient-Filled Sparkline */}
            <div className="mt-2 flex items-end justify-between gap-2">
              <span className="text-[10px] font-semibold text-emerald-200/80">
                {copy.profitBadge}
              </span>
              <svg
                viewBox="0 0 110 24"
                className="h-5 w-24 shrink-0 overflow-visible"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hero-spark-fill" x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 2 20 L 28 15 L 54 17 L 80 9 L 106 4 L 106 24 L 2 24 Z"
                  fill="url(#hero-spark-fill)"
                />
                <path
                  d="M 2 20 L 28 15 L 54 17 L 80 9 L 106 4"
                  stroke="#34D399"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="106" cy="4" r="3" fill="#6EE7B7" />
              </svg>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function HeroLedgerShowcase({
  isAuthenticated,
}: HeroLedgerShowcaseProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const hero = MARKETING_CONTENT[locale].hero;
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;
  const reduceMotion = useReducedMotion() ?? false;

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
  const showcaseParallax = useSpring(useTransform(scrollY, [0, 700], [0, -20]), {
    stiffness: 140,
    damping: 26,
  });

  const currentStage =
    stages.find((stage) => stage.id === activeStage) ?? stages[0]!;

  const uiCopy = isArabic
    ? {
        mobileBadge: 'قريباً',
        mobileHighlight: 'تطبيق إيرادي للموبايل على iOS وأندرويد',
        exploreLabel: 'كيف يعمل إيرادي؟',
        facts: ['تجربة Pro مجانية 14 يوماً', 'بدون بطاقة بنكية', 'مجاني حتى 3 وحدات'],
      }
    : {
        mobileBadge: 'Coming soon',
        mobileHighlight: 'Eirady mobile app for iOS & Android',
        exploreLabel: 'See how it works',
        facts: ['14-day free Pro trial', 'No credit card required', 'Free up to 3 units'],
      };

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-background">
      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.06)_1px,transparent_1px)] bg-size-[28px_28px] mask-[radial-gradient(ellipse_75%_65%_at_50%_15%,#000_25%,transparent_100%)]"
      />
      {/* Ambient scroll-parallax emerald & teal glow orbs */}
      <AmbientParallaxOrb
        offset={54}
        className="-top-24 inset-s-[8%] h-72 w-72 bg-emerald-400/14 dark:bg-emerald-500/16"
      />
      <AmbientParallaxOrb
        offset={-40}
        className="inset-e-[4%] top-12 h-80 w-80 bg-teal-400/10 dark:bg-teal-500/12"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Start Column: Focused Value Proposition */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <MotionReveal immediate y={16} duration={0.55} className="space-y-4">
            <a
              href="#mobile-app"
              className="group inline-flex max-w-full items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.06] py-1.5 pe-3 ps-2 text-xs font-medium text-foreground transition-colors hover:border-brand/45 hover:bg-brand/[0.11] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:hover:border-emerald-400/45 dark:hover:bg-emerald-500/15"
            >
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-brand-foreground dark:bg-emerald-400 dark:text-[#062019]">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  {!reduceMotion ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                  ) : null}
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
                </span>
                <span>{uiCopy.mobileBadge}</span>
              </span>
              <Smartphone
                className="h-3.5 w-3.5 shrink-0 text-brand dark:text-emerald-300"
                aria-hidden="true"
              />
              <span className="truncate">{uiCopy.mobileHighlight}</span>
              <DirectionalArrow
                className="h-3.5 w-3.5 shrink-0 text-brand transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 dark:text-emerald-300"
                aria-hidden="true"
              />
            </a>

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

        {/* End Column: Unified High-Craft Glassmorphic Ecosystem Showcase */}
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
            className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-linear-to-b from-[#0E2620] via-[#091A16] to-[#071411] shadow-[0_32px_80px_-24px_rgba(4,20,16,0.68)] ring-1 ring-inset ring-white/6 will-change-transform"
          >
            {/* Top Specular Edge Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/55 to-transparent"
            />

            {/* High-Craft Hybrid React + SVG Ecosystem Canvas */}
            <HighCraftEcosystemCanvas
              activeStage={activeStage}
              locale={locale}
            />

            {/* Seamlessly Integrated Stage Selector Dock */}
            <div className="relative border-t border-white/8 bg-[#06110E]/85 px-4 py-3.5 backdrop-blur-md sm:px-5">
              {/* Hairline Auto-Cycle Progress Bar along dock top edge */}
              {!isPaused ? (
                <motion.div
                  key={`dock-progress-${activeStage}`}
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: AUTO_CYCLE_MS / 1000,
                    ease: 'linear',
                  }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] origin-left bg-linear-to-r from-emerald-400/30 via-emerald-400 to-teal-300 rtl:origin-right"
                />
              ) : null}

              <div
                role="tablist"
                aria-label={uiCopy.exploreLabel}
                className="flex flex-wrap gap-1.5 rounded-xl border border-white/8 bg-white/3 p-1 sm:grid sm:grid-cols-3"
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
                        'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400 sm:text-[13px]',
                        active
                          ? 'text-[#051B15]'
                          : 'text-emerald-100/70 hover:text-white',
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="hero-stage-pill"
                          transition={EIRADY_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-emerald-400 shadow-[0_0_20px_-4px_rgba(52,211,153,0.55)]"
                        />
                      ) : null}
                      <span className="relative z-10 font-mono text-[11px] opacity-75 tabular-nums">
                        {stage.num}
                      </span>
                      <span className="relative z-10 whitespace-nowrap">
                        {stage.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 min-h-9 px-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={currentStage.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EIRADY_EASE }}
                    className="text-center text-xs leading-relaxed text-emerald-100/75 sm:text-[13px]"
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
