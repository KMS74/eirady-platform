'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import {
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

type AuthStageId = 'leases' | 'schedules' | 'collection' | 'cashflow';

interface CapabilityNode {
  id: AuthStageId;
  num: string;
  icon: React.ComponentType<{ className?: string }>;
  titleAr: string;
  descAr: string;
  titleEn: string;
  descEn: string;
  pillAr: string;
  pillEn: string;
}

const CAPABILITY_NODES: readonly CapabilityNode[] = [
  {
    id: 'leases',
    num: '01',
    icon: Building2,
    titleAr: 'الشقق والعقود',
    descAr: 'اعرف المؤجر والفاضي تلقائياً من العقود',
    titleEn: 'Properties & Leases',
    descEn: 'See rented & empty units automatically',
    pillAr: '12 شقة نشطة',
    pillEn: '12 active units',
  },
  {
    id: 'schedules',
    num: '02',
    icon: CalendarClock,
    titleAr: 'مواعيد الإيجار',
    descAr: 'تجهيز الشهور تلقائياً وتنبيهات المتأخر',
    titleEn: 'Monthly Rent',
    descEn: 'Automatic due dates & late alerts',
    pillAr: 'تجهيز تلقائي شهرياً',
    pillEn: 'Auto monthly dates',
  },
  {
    id: 'collection',
    num: '03',
    icon: Wallet,
    titleAr: 'الدفع والتأمين',
    descAr: 'سداد الأقدم أولاً وفصل كامل للتأمين',
    titleEn: 'Payments & Deposits',
    descEn: 'Oldest-first split & separate deposits',
    pillAr: 'تأمين منفصل 100%',
    pillEn: '100% separate deposit',
  },
  {
    id: 'cashflow',
    num: '04',
    icon: BarChart3,
    titleAr: 'صافي الربح والتقارير',
    descAr: 'المصاريف، 6 تقارير، وتصدير Excel',
    titleEn: 'Net Profit & Reports',
    descEn: 'Expenses, 6 reports & Excel exports',
    pillAr: '+90.2% نسبة سداد',
    pillEn: '90.2% paid',
  },
] as const;

const STAGE_ORDER: readonly AuthStageId[] = [
  'leases',
  'schedules',
  'collection',
  'cashflow',
];

const AUTO_CYCLE_MS = 4400;

const CHART_BARS = [34, 48, 42, 60, 56, 76, 88] as const;

function InteractiveAuthIllustration({
  activeStage,
  isArabic,
}: {
  activeStage: AuthStageId;
  isArabic: boolean;
}) {
  const isLeases = activeStage === 'leases';
  const isSchedules = activeStage === 'schedules';
  const isCollection = activeStage === 'collection';
  const isCashflow = activeStage === 'cashflow';

  const textDir = isArabic ? 'rtl' : 'ltr';

  const labels = isArabic
    ? {
        liveTag: 'حساباتك مترابطة تلقائياً',
        buildingTitle: 'عمارة النيل',
        buildingSub: '12 شقة • 3 أدوار',
        leaseChip: 'عقد مسجّل',
        scheduleTitle: 'مواعيد الشهر',
        scheduleMeta: '5 مدفوع • 1 قريب',
        collectionTitle: 'دفع تلقائي + التأمين',
        collectionMeta: 'التأمين منفصل عن الإيجار',
        profitLabel: 'صافي الربح',
        profitAmount: '393,350 ج.م',
        profitDelta: '+90.2%',
        profitSub: 'بعد خصم المصاريف',
      }
    : {
        liveTag: 'Everything Connected Automatically',
        buildingTitle: 'Nile Residence',
        buildingSub: '12 units • 3 floors',
        leaseChip: 'Lease Active',
        scheduleTitle: 'Monthly Rent',
        scheduleMeta: '5 paid • 1 due soon',
        collectionTitle: 'Auto Split + Deposit',
        collectionMeta: 'Deposit kept separate',
        profitLabel: 'Net Profit',
        profitAmount: 'EGP 393,350',
        profitDelta: '+90.2%',
        profitSub: 'After property expenses',
      };

  return (
    <div
      dir="ltr"
      className="relative overflow-hidden rounded-[22px] border border-emerald-400/20 bg-linear-to-b from-[#0D2620] via-[#081915] to-[#06120F] p-4 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/[0.06] xl:p-5"
    >
      {/* Top Specular Highlight Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/55 to-transparent"
      />

      {/* Fine Architectural Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(167,243,208,0.12)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_90%_85%_at_50%_50%,#000_30%,transparent_100%)]"
      />

      {/* Breathing Core Glow */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.78, 0.45] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/16 blur-3xl"
      />

      {/* Micro Header Bar inside Illustration */}
      <div
        dir={textDir}
        className="relative z-10 mb-3.5 flex items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5"
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-[11px] font-semibold text-emerald-100/85">
            {labels.liveTag}
          </span>
        </div>
        <span
          dir="ltr"
          className="font-mono text-[10px] font-semibold text-emerald-300/80 tabular-nums"
        >
          {STAGE_ORDER.indexOf(activeStage) + 1} / 4
        </span>
      </div>

      {/* Animated SVG Energy Conduit Layer (sits strictly behind opaque glass cards) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 520 220"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 top-10 z-0 h-[calc(100%-2.5rem)] w-full"
      >
        {/* Building -> Middle Top (Schedules) */}
        <path
          d="M 158 92 C 172 92, 172 64, 188 64"
          stroke="#34D399"
          strokeOpacity="0.22"
          strokeWidth="1.75"
        />
        <motion.path
          d="M 158 92 C 172 92, 172 64, 188 64"
          stroke="#34D399"
          strokeDasharray="4 4"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isLeases || isSchedules ? 0.95 : 0.24,
            strokeWidth: isLeases || isSchedules ? 2.2 : 1.4,
            strokeDashoffset: isLeases || isSchedules ? [0, -16] : 0,
          }}
          transition={{
            strokeDashoffset:
              isLeases || isSchedules
                ? { duration: 1.05, repeat: Infinity, ease: 'linear' }
                : { duration: 0.25 },
            strokeOpacity: { duration: 0.25 },
          }}
        />

        {/* Building -> Middle Bottom (Collection & Vault) */}
        <path
          d="M 158 128 C 172 128, 172 156, 188 156"
          stroke="#F59E0B"
          strokeOpacity="0.22"
          strokeWidth="1.75"
        />
        <motion.path
          d="M 158 128 C 172 128, 172 156, 188 156"
          stroke="#FBBF24"
          strokeDasharray="4 4"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isCollection ? 0.95 : 0.24,
            strokeWidth: isCollection ? 2.2 : 1.4,
            strokeDashoffset: isCollection ? [0, -16] : 0,
          }}
          transition={{
            strokeDashoffset: isCollection
              ? { duration: 1.05, repeat: Infinity, ease: 'linear' }
              : { duration: 0.25 },
            strokeOpacity: { duration: 0.25 },
          }}
        />

        {/* Middle Top -> Right Cash Flow */}
        <path
          d="M 332 64 C 346 64, 346 96, 362 96"
          stroke="#34D399"
          strokeOpacity="0.22"
          strokeWidth="1.75"
        />
        <motion.path
          d="M 332 64 C 346 64, 346 96, 362 96"
          stroke="#34D399"
          strokeDasharray="4 4"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isSchedules || isCashflow ? 0.95 : 0.24,
            strokeWidth: isSchedules || isCashflow ? 2.2 : 1.4,
            strokeDashoffset: isSchedules || isCashflow ? [0, -16] : 0,
          }}
          transition={{
            strokeDashoffset:
              isSchedules || isCashflow
                ? { duration: 1.05, repeat: Infinity, ease: 'linear' }
                : { duration: 0.25 },
            strokeOpacity: { duration: 0.25 },
          }}
        />

        {/* Middle Bottom -> Right Cash Flow */}
        <path
          d="M 332 156 C 346 156, 346 124, 362 124"
          stroke="#34D399"
          strokeOpacity="0.22"
          strokeWidth="1.75"
        />
        <motion.path
          d="M 332 156 C 346 156, 346 124, 362 124"
          stroke="#34D399"
          strokeDasharray="4 4"
          strokeLinecap="round"
          animate={{
            strokeOpacity: isCollection || isCashflow ? 0.95 : 0.24,
            strokeWidth: isCollection || isCashflow ? 2.2 : 1.4,
            strokeDashoffset: isCollection || isCashflow ? [0, -16] : 0,
          }}
          transition={{
            strokeDashoffset:
              isCollection || isCashflow
                ? { duration: 1.05, repeat: Infinity, ease: 'linear' }
                : { duration: 0.25 },
            strokeOpacity: { duration: 0.25 },
          }}
        />
      </svg>

      {/* 3-Column Interactive Workflow Nodes */}
      <div className="relative z-10 grid grid-cols-[1fr_1.08fr_1.15fr] items-center gap-3.5">
        {/* COL 1: Isometric Modern Building & Lease Node */}
        <motion.div
          animate={{
            scale: isLeases ? 1.02 : 0.985,
            opacity: isLeases ? 1 : 0.88,
          }}
          transition={EIRADY_SPRING}
          className={cn(
            'relative flex flex-col items-center rounded-xl border p-3 text-center backdrop-blur-md transition-colors duration-300',
            isLeases
              ? 'border-emerald-400/60 bg-[#0A251F]/95 shadow-[0_0_28px_-8px_rgba(52,211,153,0.4),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
              : 'border-white/12 bg-[#0A211C]/92',
          )}
        >
          {/* Crisp Architectural Isometric Building SVG */}
          <div className="relative mb-2">
            <svg
              viewBox="0 0 112 108"
              className="h-[88px] w-[92px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
              fill="none"
              aria-hidden="true"
            >
              {/* Isometric Top Roof */}
              <path
                d="M 56 8 L 98 26 L 56 44 L 14 26 Z"
                fill="#133D33"
                stroke="#6EE7B7"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />
              {/* Left Wall */}
              <path
                d="M 14 26 L 56 44 L 56 100 L 14 82 Z"
                fill="#0A231D"
                stroke="#34D399"
                strokeOpacity="0.4"
                strokeWidth="1.25"
              />
              {/* Right Wall */}
              <path
                d="M 98 26 L 56 44 L 56 100 L 98 82 Z"
                fill="#0F3129"
                stroke="#34D399"
                strokeOpacity="0.5"
                strokeWidth="1.25"
              />
              {/* Glowing Unit Windows (Left Wall) */}
              <motion.path
                d="M 22 39 L 34 44 L 34 54 L 22 49 Z"
                fill="#10B981"
                animate={{ fillOpacity: isLeases ? [0.7, 1, 0.7] : 0.75 }}
                transition={{ duration: 2.2, repeat: Infinity }}
              />
              <path d="M 39 46 L 50 51 L 50 61 L 39 56 Z" fill="#34D399" fillOpacity="0.85" />
              <path d="M 22 57 L 34 62 L 34 72 L 22 67 Z" fill="#10B981" fillOpacity="0.7" />
              <path d="M 39 64 L 50 69 L 50 79 L 39 74 Z" fill="#F59E0B" fillOpacity="0.9" />
              {/* Glowing Unit Windows (Right Wall) */}
              <path d="M 62 51 L 73 46 L 73 56 L 62 61 Z" fill="#34D399" fillOpacity="0.9" />
              <motion.path
                d="M 78 44 L 90 39 L 90 49 L 78 54 Z"
                fill="#10B981"
                animate={{ fillOpacity: isLeases ? [0.65, 1, 0.65] : 0.8 }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 0.4 }}
              />
              <path d="M 62 69 L 73 64 L 73 74 L 62 79 Z" fill="#10B981" fillOpacity="0.85" />
              <path
                d="M 78 62 L 90 57 L 90 67 L 78 72 Z"
                fill="#071915"
                stroke="#94A3B8"
                strokeOpacity="0.55"
                strokeDasharray="2.5 2"
                strokeWidth="1"
              />
            </svg>
            <motion.span
              animate={isLeases ? { y: [0, -3, 0] } : { y: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-0.5 right-0 flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/50 bg-[#0B231D] text-emerald-300 shadow-lg"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
            </motion.span>
          </div>

          <div dir={textDir} className="space-y-1">
            <p className="font-display text-xs font-bold text-white">
              {labels.buildingTitle}
            </p>
            <p className="text-[10px] font-medium text-emerald-200/75 tabular-nums">
              {labels.buildingSub}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
              <CheckCircle2 className="h-2.5 w-2.5" />
              <span>{labels.leaseChip}</span>
            </span>
          </div>
        </motion.div>

        {/* COL 2: Stacked Schedules & Collection/Vault Engine Nodes */}
        <div className="flex flex-col gap-2.5">
          {/* Auto Rent Schedules Node */}
          <motion.div
            dir={textDir}
            animate={{
              scale: isSchedules ? 1.02 : 0.985,
              opacity: isSchedules ? 1 : 0.88,
            }}
            transition={EIRADY_SPRING}
            className={cn(
              'rounded-xl border p-2.5 backdrop-blur-md transition-colors duration-300',
              isSchedules
                ? 'border-emerald-400/60 bg-[#0A251F]/95 shadow-[0_0_24px_-8px_rgba(52,211,153,0.4),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
                : 'border-white/12 bg-[#0A211C]/92',
            )}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold text-white">
                  {labels.scheduleTitle}
                </p>
                <p className="truncate text-[9.5px] text-emerald-200/75">
                  {labels.scheduleMeta}
                </p>
              </div>
            </div>
            {/* Mini Animated Schedule Status Dots */}
            <div className="mt-2 grid grid-cols-6 gap-1">
              {[0, 1, 2, 3, 4, 5].map((cell) => (
                <motion.span
                  key={cell}
                  animate={
                    isSchedules
                      ? { opacity: [0.65, 1, 0.65] }
                      : { opacity: 0.85 }
                  }
                  transition={{
                    duration: 1.6,
                    delay: cell * 0.12,
                    repeat: isSchedules ? Infinity : 0,
                  }}
                  className={cn(
                    'h-2 rounded-xs',
                    cell < 5 ? 'bg-emerald-400/85' : 'bg-amber-400/90',
                  )}
                />
              ))}
            </div>
          </motion.div>

          {/* FIFO Collection & Isolated Deposit Vault Node */}
          <motion.div
            dir={textDir}
            animate={{
              scale: isCollection ? 1.02 : 0.985,
              opacity: isCollection ? 1 : 0.88,
            }}
            transition={EIRADY_SPRING}
            className={cn(
              'rounded-xl border p-2.5 backdrop-blur-md transition-colors duration-300',
              isCollection
                ? 'border-amber-400/60 bg-[#1B1D13]/95 shadow-[0_0_24px_-8px_rgba(251,191,36,0.32),inset_0_1px_0_0_rgba(255,255,255,0.1)]'
                : 'border-amber-400/25 bg-[#151D17]/92',
            )}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold text-white">
                  {labels.collectionTitle}
                </p>
                <p className="truncate text-[9.5px] text-amber-200/80">
                  {labels.collectionMeta}
                </p>
              </div>
            </div>
            {/* Split FIFO Bar */}
            <div className="mt-2 flex h-1.5 gap-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                animate={{ width: isCollection ? '38%' : '32%' }}
                transition={EIRADY_SPRING}
                className="h-full rounded-full bg-emerald-400"
              />
              <motion.div
                animate={{ width: isCollection ? '46%' : '42%' }}
                transition={EIRADY_SPRING}
                className="h-full rounded-full bg-teal-400"
              />
              <div className="h-full w-[16%] rounded-full bg-amber-400" />
            </div>
          </motion.div>
        </div>

        {/* COL 3: Live Cash Flow Analytics Card */}
        <motion.div
          dir={textDir}
          animate={{
            scale: isCashflow ? 1.02 : 0.985,
            opacity: isCashflow ? 1 : 0.88,
          }}
          transition={EIRADY_SPRING}
          className={cn(
            'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
            isCashflow
              ? 'border-emerald-400/60 bg-[#0A251F]/95 shadow-[0_0_28px_-8px_rgba(52,211,153,0.42),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
              : 'border-white/12 bg-[#0A211C]/92',
          )}
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <p className="truncate text-[10px] font-medium text-emerald-200/80">
                {labels.profitLabel}
              </p>
              <span
                dir="ltr"
                className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-emerald-300 tabular-nums"
              >
                {labels.profitDelta}
              </span>
            </div>
            <p className="truncate font-mono text-sm font-bold text-white tabular-nums">
              {labels.profitAmount}
            </p>
          </div>

          {/* Animated Bars + Glowing Trend Curve */}
          <div dir="ltr" className="relative mt-3 h-20 w-full">
            <div className="flex h-full items-end justify-between gap-1.5 px-0.5">
              {CHART_BARS.map((height, idx) => (
                <motion.div
                  key={idx}
                  initial={false}
                  animate={{
                    height: `${isCashflow ? Math.min(100, height + 8) : height}%`,
                    opacity: isCashflow ? 1 : 0.72,
                  }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.035,
                    ease: EIRADY_EASE,
                  }}
                  className="w-full rounded-t-sm bg-linear-to-t from-emerald-600/80 via-emerald-500/85 to-emerald-300"
                />
              ))}
            </div>

            {/* Overlay Trend Line */}
            <svg
              viewBox="0 0 140 60"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              fill="none"
              aria-hidden="true"
            >
              <motion.path
                d="M 4 46 C 28 38, 44 42, 66 30 C 88 18, 108 22, 134 6"
                stroke="#6EE7B7"
                strokeWidth="2.2"
                strokeLinecap="round"
                initial={{ pathLength: 0.75 }}
                animate={{ pathLength: isCashflow ? 1 : 0.85 }}
                transition={{ duration: 0.6, ease: EIRADY_EASE }}
              />
              <motion.circle
                cx="134"
                cy="6"
                fill="#FBBF24"
                animate={{ r: isCashflow ? [3.2, 4.8, 3.2] : 3 }}
                transition={{
                  duration: 1.5,
                  repeat: isCashflow ? Infinity : 0,
                }}
              />
            </svg>
          </div>

          <p className="mt-2 truncate text-[9.5px] font-medium text-emerald-100/70">
            {labels.profitSub}
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export function AuthShowcasePanel() {
  const tApp = useTranslations('app');
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';

  const [activeStage, setActiveStage] = React.useState<AuthStageId>('leases');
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

  const trustFacts = isArabic
    ? ['تجربة Pro مجانية 14 يوماً', 'التأمين منفصل عن الإيجار', 'حفظ آمن للعقود والإيصالات']
    : ['14-day free Pro trial', 'Separate deposits', 'Safe contract storage'];

  return (
    <aside className="glass-sidebar relative hidden overflow-y-auto border-e border-white/10 text-sidebar-foreground lg:col-span-6 lg:flex">
      {/* Dynamic Ambient Mesh Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.div
          animate={{ x: [0, 18, 0], y: [0, -14, 0], opacity: [0.55, 0.8, 0.55] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 start-[10%] h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -16, 0], y: [0, 16, 0], opacity: [0.45, 0.72, 0.45] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 end-[5%] h-80 w-80 rounded-full bg-teal-500/16 blur-3xl"
        />
      </div>

      {/* Balanced Centered Inner Container */}
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-xl flex-col justify-between px-8 py-7 xl:px-11 xl:py-9">
        {/* Top Brand Header + Live Trial Pill */}
        <MotionReveal
          immediate
          y={10}
          duration={0.45}
          className="flex items-center justify-between gap-3"
        >
          <Link
            href="/"
            className="flex w-fit items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <BrandLogoMark size="lg" className="h-10 w-10" />
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-white">
                {tApp('brand')}
              </p>
              <p className="text-xs text-emerald-100/60">{tApp('tagline')}</p>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <Sparkles className="h-3 w-3 text-emerald-300" aria-hidden="true" />
            <span>{isArabic ? 'لملاك العقارات' : 'For Landlords'}</span>
          </span>
        </MotionReveal>

        {/* Center Headline + Interactive Motion Illustration + Synchronized 4-Node Grid */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="my-auto space-y-5 py-6"
        >
          <MotionReveal immediate delay={0.06} y={14} duration={0.5} className="space-y-2">
            <h2
              className={
                isArabic
                  ? 'font-display text-2xl font-bold leading-[1.4] tracking-tight text-white xl:text-[1.78rem]'
                  : 'font-display text-2xl font-bold leading-[1.2] tracking-tight text-white xl:text-[1.92rem]'
              }
            >
              {isArabic
                ? 'اعرف بالظبط كام إيجار مطلوب، كام اتحصّل، وكام صافي ربح عقاراتك.'
                : 'Know exactly what rent is due, what has been paid, and your real profit.'}
            </h2>
            <p className="text-sm leading-relaxed text-emerald-100/65">
              {isArabic
                ? 'مكان واحد بسيط يجمع شققك وعقودك والإيجارات والمصاريف والتقارير.'
                : 'One simple place connecting your units, leases, rent payments, expenses, and reports.'}
            </p>
          </MotionReveal>

          {/* Interactive Architectural Motion Illustration */}
          <MotionReveal immediate delay={0.12} y={16} duration={0.55}>
            <InteractiveAuthIllustration
              activeStage={activeStage}
              isArabic={isArabic}
            />
          </MotionReveal>

          {/* 4 Synchronized Interactive Capability Cards */}
          <MotionReveal immediate delay={0.18} y={14} duration={0.5}>
            <div
              role="tablist"
              aria-label={isArabic ? 'مراحل تدفق العمل' : 'Workflow stages'}
              className="grid grid-cols-2 gap-2.5"
            >
              {CAPABILITY_NODES.map((node) => {
                const Icon = node.icon;
                const isActive = activeStage === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveStage(node.id);
                      setIsPaused(true);
                    }}
                    onMouseEnter={() => setActiveStage(node.id)}
                    className={cn(
                      'group relative flex items-start gap-2.5 overflow-hidden rounded-xl border px-3.5 py-3 text-start backdrop-blur-md transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400',
                      isActive
                        ? 'border-emerald-400/45 bg-white/[0.085] shadow-[0_12px_30px_-14px_rgba(16,185,129,0.45)]'
                        : 'border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.06]',
                    )}
                  >
                    {/* Animated Hairline Progress Bar on Active Card */}
                    {isActive && !isPaused ? (
                      <motion.span
                        key={`auth-card-progress-${node.id}`}
                        aria-hidden="true"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: AUTO_CYCLE_MS / 1000,
                          ease: 'linear',
                        }}
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-linear-to-r from-emerald-400 via-teal-300 to-emerald-400 rtl:origin-right"
                      />
                    ) : isActive ? (
                      <motion.span
                        layoutId="auth-card-active-bar"
                        transition={EIRADY_SPRING}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-400"
                      />
                    ) : null}

                    <div
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 transition-all duration-200',
                        isActive
                          ? 'scale-105 bg-emerald-500/25 text-emerald-300 ring-emerald-400/45'
                          : 'bg-white/[0.06] text-emerald-200/70 ring-white/10 group-hover:text-emerald-300',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="truncate text-xs font-semibold text-white">
                          {isArabic ? node.titleAr : node.titleEn}
                        </p>
                        <span className="font-mono text-[10px] font-semibold text-emerald-300/75 tabular-nums">
                          {node.num}
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug text-emerald-100/65">
                        {isArabic ? node.descAr : node.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </MotionReveal>
        </div>

        {/* Bottom Institutional Trust Strip */}
        <MotionReveal
          immediate
          delay={0.24}
          y={10}
          duration={0.45}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/[0.08] pt-4 text-[11px] font-medium text-emerald-100/65"
        >
          {trustFacts.map((fact) => (
            <span key={fact} className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>{fact}</span>
            </span>
          ))}
        </MotionReveal>
      </div>
    </aside>
  );
}
