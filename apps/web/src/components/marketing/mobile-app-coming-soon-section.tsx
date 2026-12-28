'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  Apple,
  BellRing,
  CheckCircle2,
  Play,
  Receipt,
  Share2,
  Zap,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useLocale } from 'next-intl';
import {
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionCounter,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

type FeatureTabId = 'overview' | 'payments' | 'receipts';
type UnitStatus = 'paid' | 'due' | 'late';

interface UnitPreviewRow {
  unit: string;
  amount: string;
  statusLabel: string;
  status: UnitStatus;
}

interface FeatureTabCopy {
  id: FeatureTabId;
  title: string;
  description: string;
}

interface MobileAppCopy {
  statusLine: string;
  title: string;
  subtitle: string;
  tabsAriaLabel: string;
  features: readonly [FeatureTabCopy, FeatureTabCopy, FeatureTabCopy];
  appStoreName: string;
  googlePlayName: string;
  soonLabel: string;
  phoneLabel: string;
  greeting: string;
  collectedLabel: string;
  amount: string;
  currency: string;
  collectedRatio: string;
  rows: readonly [UnitPreviewRow, UnitPreviewRow, UnitPreviewRow];
  paymentScreen: {
    heading: string;
    unitLabel: string;
    unitValue: string;
    amountLabel: string;
    amountValue: string;
    methodLabel: string;
    methodValue: string;
    confirmLabel: string;
  };
  receiptScreen: {
    heading: string;
    receiptNumber: string;
    tenantLabel: string;
    tenantName: string;
    unitValue: string;
    paidLabel: string;
    amountValue: string;
    shareLabel: string;
  };
}

const COPY: Record<SupportedLocale, MobileAppCopy> = {
  ar: {
    statusLine: 'قريباً على iOS وأندرويد',
    title: 'كل عقاراتك في جيبك',
    subtitle:
      'تطبيق إيرادي للموبايل في الطريق — متاح مجاناً لكل المستخدمين على جميع الباقات لمتابعة إيجاراتك وحساباتك من أي مكان.',
    tabsAriaLabel: 'معاينة مميزات تطبيق الموبايل',
    features: [
      {
        id: 'overview',
        title: 'متابعة فورية للإيجارات',
        description: 'اعرف المحصّل والمستحق والمتأخر لكل وحدة بنظرة واحدة.',
      },
      {
        id: 'payments',
        title: 'تسجيل الدفعات في ثواني',
        description: 'سجّل التحويل أو الكاش فوراً مع تحديث تلقائي للرصيد.',
      },
      {
        id: 'receipts',
        title: 'إيصالات PDF على واتساب',
        description: 'ابعت إيصال دفع منظم للمستأجر بضغطة واحدة.',
      },
    ],
    appStoreName: 'App Store',
    googlePlayName: 'Google Play',
    soonLabel: 'قريباً',
    phoneLabel: 'معاينة تطبيق إيرادي للموبايل',
    greeting: 'صباح الخير يا أحمد',
    collectedLabel: 'المحصّل هذا الشهر',
    amount: '48,500',
    currency: 'ج.م',
    collectedRatio: '78%',
    rows: [
      {
        unit: 'شقة 4B',
        amount: '8,000',
        statusLabel: 'مدفوع',
        status: 'paid',
      },
      {
        unit: 'شقة 2A',
        amount: '6,500',
        statusLabel: 'خلال 3 أيام',
        status: 'due',
      },
      {
        unit: 'شقة 7C',
        amount: '7,000',
        statusLabel: 'متأخر',
        status: 'late',
      },
    ],
    paymentScreen: {
      heading: 'تسجيل دفعة سريعة',
      unitLabel: 'الوحدة',
      unitValue: 'شقة 4B — إيجار الشهر',
      amountLabel: 'المبلغ',
      amountValue: '8,000 ج.م',
      methodLabel: 'طريقة الدفع',
      methodValue: 'إنستاباي',
      confirmLabel: 'تم الحفظ وتحديث الرصيد',
    },
    receiptScreen: {
      heading: 'إيصال استلام إيجار',
      receiptNumber: '#1042',
      tenantLabel: 'المستأجر',
      tenantName: 'محمد طارق',
      unitValue: 'شقة 4B',
      paidLabel: 'تم السداد بالكامل',
      amountValue: '8,000 ج.م',
      shareLabel: 'مشاركة PDF عبر واتساب',
    },
  },
  en: {
    statusLine: 'Coming soon to iOS & Android',
    title: 'Your whole portfolio, in your pocket',
    subtitle:
      'The Eirady mobile app is on its way — included free for every user on every plan to track rent and cash flow from anywhere.',
    tabsAriaLabel: 'Preview mobile app capabilities',
    features: [
      {
        id: 'overview',
        title: 'Instant rent visibility',
        description: 'See collected, upcoming, and late rent at a glance.',
      },
      {
        id: 'payments',
        title: 'Log payments in seconds',
        description: 'Record bank transfers or cash with instant ledger sync.',
      },
      {
        id: 'receipts',
        title: 'PDF receipts on WhatsApp',
        description: 'Send a clean payment receipt to your tenant in one tap.',
      },
    ],
    appStoreName: 'App Store',
    googlePlayName: 'Google Play',
    soonLabel: 'Soon',
    phoneLabel: 'Preview of the Eirady mobile app',
    greeting: 'Good morning, Ahmed',
    collectedLabel: 'Collected this month',
    amount: '48,500',
    currency: 'EGP',
    collectedRatio: '78%',
    rows: [
      {
        unit: 'Unit 4B',
        amount: '8,000',
        statusLabel: 'Paid',
        status: 'paid',
      },
      {
        unit: 'Unit 2A',
        amount: '6,500',
        statusLabel: 'In 3 days',
        status: 'due',
      },
      {
        unit: 'Unit 7C',
        amount: '7,000',
        statusLabel: 'Late',
        status: 'late',
      },
    ],
    paymentScreen: {
      heading: 'Quick payment',
      unitLabel: 'Unit',
      unitValue: 'Unit 4B — Monthly rent',
      amountLabel: 'Amount',
      amountValue: '8,000 EGP',
      methodLabel: 'Method',
      methodValue: 'InstaPay',
      confirmLabel: 'Saved & balance updated',
    },
    receiptScreen: {
      heading: 'Rent receipt',
      receiptNumber: '#1042',
      tenantLabel: 'Tenant',
      tenantName: 'Mohamed Tarek',
      unitValue: 'Unit 4B',
      paidLabel: 'Paid in full',
      amountValue: '8,000 EGP',
      shareLabel: 'Share PDF on WhatsApp',
    },
  },
};

const FEATURE_ICONS: Record<
  FeatureTabId,
  React.ComponentType<{ className?: string }>
> = {
  overview: BellRing,
  payments: Zap,
  receipts: Receipt,
};

const STATUS_DOT_STYLES: Record<UnitStatus, string> = {
  paid: 'bg-emerald-400',
  due: 'bg-amber-400',
  late: 'bg-rose-400',
};

const STATUS_TEXT_STYLES: Record<UnitStatus, string> = {
  paid: 'text-emerald-300',
  due: 'text-amber-300',
  late: 'text-rose-300',
};

export function MobileAppComingSoonSection() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = COPY[locale];
  const reduce = useReducedMotion() ?? false;

  const [activeTab, setActiveTab] = React.useState<FeatureTabId>('overview');

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), {
    stiffness: 160,
    damping: 22,
  });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), {
    stiffness: 160,
    damping: 22,
  });

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    mx.set((event.clientX - rect.left) / rect.width - 0.5);
    my.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <section
      id="mobile-app"
      aria-labelledby="mobile-app-title"
      className="scroll-mt-20 border-b border-border/80 bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <MotionReveal>
          <div className="glass-dark-showcase relative overflow-hidden rounded-4xl px-6 py-12 text-white sm:px-12 sm:py-16 lg:px-16">
            {/* Calm ambient emerald horizon glow */}
            <motion.div
              aria-hidden="true"
              animate={
                reduce
                  ? undefined
                  : { opacity: [0.4, 0.65, 0.4], scale: [1, 1.05, 1] }
              }
              transition={
                reduce
                  ? undefined
                  : { duration: 9, repeat: Infinity, ease: 'easeInOut' }
              }
              className="pointer-events-none absolute -bottom-36 -inset-e-20 h-110 w-110 rounded-full bg-emerald-500/20 blur-3xl print:hidden"
            />

            <div className="relative grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Editorial Copy + Interactive Feature Tabs */}
              <div className="space-y-8 lg:col-span-7">
                <div className="space-y-4">
                  <p className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300/95 sm:text-sm">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      {!reduce ? (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      ) : null}
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>{copy.statusLine}</span>
                  </p>

                  <h2
                    id="mobile-app-title"
                    className="font-display text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]"
                  >
                    {copy.title}
                  </h2>

                  <p className="max-w-[50ch] text-sm leading-relaxed text-slate-300 sm:text-base">
                    {copy.subtitle}
                  </p>
                </div>

                {/* Interactive Feature Tabs controlling the live phone preview */}
                <div
                  role="tablist"
                  aria-label={copy.tabsAriaLabel}
                  className="space-y-1.5"
                >
                  {copy.features.map((feature) => {
                    const Icon = FEATURE_ICONS[feature.id];
                    const isActive = activeTab === feature.id;
                    return (
                      <button
                        key={feature.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(feature.id)}
                        className={cn(
                          'group relative flex w-full items-start gap-3.5 rounded-2xl px-4 py-3.5 text-start transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400/60',
                          isActive
                            ? 'text-white'
                            : 'text-slate-300/80 hover:bg-white/[0.03] hover:text-white',
                        )}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="mobile-app-feature-active"
                            transition={EIRADY_SPRING}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-2xl border border-white/10 bg-white/[0.06]"
                          />
                        ) : null}

                        <span
                          className={cn(
                            'relative z-10 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                            isActive
                              ? 'bg-emerald-400/20 text-emerald-300'
                              : 'bg-white/[0.05] text-slate-400 group-hover:text-emerald-300',
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>

                        <div className="relative z-10 min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold sm:text-[15px]">
                            {feature.title}
                          </p>
                          <p className="text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                            {feature.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Integrated Platform Badges */}
                <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
                  <div
                    role="button"
                    aria-disabled="true"
                    tabIndex={-1}
                    className="inline-flex cursor-not-allowed items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-white/85 transition-colors hover:border-white/20 select-none"
                  >
                    <Apple className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold">
                      {copy.appStoreName}
                    </span>
                    <span className="rounded-full bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {copy.soonLabel}
                    </span>
                  </div>

                  <div
                    role="button"
                    aria-disabled="true"
                    tabIndex={-1}
                    className="inline-flex cursor-not-allowed items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-white/85 transition-colors hover:border-white/20 select-none"
                  >
                    <Play className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold">
                      {copy.googlePlayName}
                    </span>
                    <span className="rounded-full bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {copy.soonLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Floating Phone Centerpiece */}
              <div className="relative order-first flex items-center justify-center lg:order-none lg:col-span-5">
                {/* Grounded subtle shadow glow under phone */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-4 h-12 w-48 rounded-full bg-emerald-500/20 blur-2xl print:hidden"
                />

                <div
                  onPointerMove={handlePointerMove}
                  onPointerLeave={handlePointerLeave}
                  style={{ perspective: 1200 }}
                  className="relative"
                >
                  <motion.div
                    style={
                      reduce
                        ? undefined
                        : { rotateX, rotateY, transformStyle: 'preserve-3d' }
                    }
                  >
                    <motion.div
                      animate={reduce ? undefined : { y: [0, -8, 0] }}
                      transition={
                        reduce
                          ? undefined
                          : {
                              duration: 6,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }
                      }
                      role="img"
                      aria-label={copy.phoneLabel}
                      className="relative aspect-[9/19] w-[252px] overflow-hidden rounded-[2.75rem] border-[8px] border-[#0a0f16] bg-[#0d141d] shadow-[0_32px_70px_-24px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.12)] sm:w-[276px]"
                    >
                      {/* Top glass sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-white/[0.07] to-transparent"
                      />

                      {/* Status Bar + Dynamic Island */}
                      <div
                        aria-hidden="true"
                        className="relative z-20 flex items-center justify-between px-5 pt-3 text-[10px] font-semibold text-white/70"
                      >
                        <span className="font-mono tabular-nums">9:41</span>
                        <span className="absolute top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          <span className="h-2 w-3.5 rounded-[3px] border border-white/40 p-[1px]">
                            <span className="block h-full w-full rounded-[1px] bg-white/75" />
                          </span>
                        </span>
                      </div>

                      {/* Animated Interactive Screen Views */}
                      <div aria-hidden="true" className="p-4 pt-5">
                        <AnimatePresence mode="wait" initial={false}>
                          {activeTab === 'overview' ? (
                            <motion.div
                              key="screen-overview"
                              initial={
                                reduce ? false : { opacity: 0, y: 10 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={reduce ? undefined : { opacity: 0, y: -8 }}
                              transition={{
                                duration: 0.26,
                                ease: EIRADY_EASE,
                              }}
                              className="space-y-4"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs font-medium text-slate-300">
                                  {copy.greeting}
                                </p>
                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                              </div>

                              <div className="space-y-3 rounded-2xl border border-emerald-400/20 bg-linear-to-br from-emerald-500/20 via-emerald-500/10 to-transparent p-4">
                                <div className="flex items-center justify-between text-[11px] text-emerald-100/80">
                                  <span>{copy.collectedLabel}</span>
                                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                                    {copy.collectedRatio}
                                  </span>
                                </div>
                                <div className="flex items-baseline gap-1.5">
                                  <MotionCounter
                                    value={copy.amount}
                                    className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums"
                                  />
                                  <span className="text-xs font-medium text-emerald-200/80">
                                    {copy.currency}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                  <motion.div
                                    initial={
                                      reduce ? { width: '78%' } : { width: 0 }
                                    }
                                    animate={{ width: '78%' }}
                                    transition={{
                                      duration: reduce ? 0 : 0.9,
                                      ease: EIRADY_EASE,
                                    }}
                                    className="h-full rounded-full bg-emerald-400"
                                  />
                                </div>
                              </div>

                              <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5">
                                {copy.rows.map((row, idx) => (
                                  <motion.div
                                    key={row.unit}
                                    initial={
                                      reduce
                                        ? false
                                        : { opacity: 0, x: isArabic ? 10 : -10 }
                                    }
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{
                                      duration: 0.35,
                                      ease: EIRADY_EASE,
                                      delay: reduce ? 0 : 0.08 * idx,
                                    }}
                                    className="flex items-center justify-between gap-2 py-3 text-xs"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        className={cn(
                                          'h-1.5 w-1.5 shrink-0 rounded-full',
                                          STATUS_DOT_STYLES[row.status],
                                        )}
                                      />
                                      <span className="truncate font-semibold text-white">
                                        {row.unit}
                                      </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                        {row.amount}
                                      </span>
                                      <span
                                        className={cn(
                                          'text-[11px] font-medium',
                                          STATUS_TEXT_STYLES[row.status],
                                        )}
                                      >
                                        {row.statusLabel}
                                      </span>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            </motion.div>
                          ) : activeTab === 'payments' ? (
                            <motion.div
                              key="screen-payments"
                              initial={
                                reduce ? false : { opacity: 0, y: 10 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={reduce ? undefined : { opacity: 0, y: -8 }}
                              transition={{
                                duration: 0.26,
                                ease: EIRADY_EASE,
                              }}
                              className="space-y-4"
                            >
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-white">
                                  {copy.paymentScreen.heading}
                                </p>
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                                  <Zap className="h-3.5 w-3.5" />
                                </span>
                              </div>

                              <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                                <div className="space-y-1">
                                  <p className="text-[10px] text-slate-400">
                                    {copy.paymentScreen.unitLabel}
                                  </p>
                                  <p className="text-xs font-semibold text-white">
                                    {copy.paymentScreen.unitValue}
                                  </p>
                                </div>
                                <div className="h-px bg-white/[0.07]" />
                                <div className="flex items-center justify-between">
                                  <div className="space-y-0.5">
                                    <p className="text-[10px] text-slate-400">
                                      {copy.paymentScreen.amountLabel}
                                    </p>
                                    <p className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
                                      {copy.paymentScreen.amountValue}
                                    </p>
                                  </div>
                                  <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-200">
                                    {copy.paymentScreen.methodValue}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/15 px-3 py-3 text-xs font-semibold text-emerald-200">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                                <span>{copy.paymentScreen.confirmLabel}</span>
                              </div>
                            </motion.div>
                          ) : (
                            <motion.div
                              key="screen-receipts"
                              initial={
                                reduce ? false : { opacity: 0, y: 10 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={reduce ? undefined : { opacity: 0, y: -8 }}
                              transition={{
                                duration: 0.26,
                                ease: EIRADY_EASE,
                              }}
                              className="space-y-4"
                            >
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-white">
                                  {copy.receiptScreen.heading}
                                </p>
                                <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                                  {copy.receiptScreen.receiptNumber}
                                </span>
                              </div>

                              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-slate-400">
                                    {copy.receiptScreen.tenantLabel}
                                  </span>
                                  <span className="font-semibold text-white">
                                    {copy.receiptScreen.tenantName}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-slate-400">
                                    {copy.receiptScreen.unitValue}
                                  </span>
                                  <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                    {copy.receiptScreen.paidLabel}
                                  </span>
                                </div>
                                <div className="border-t border-dashed border-white/15 pt-3 text-center">
                                  <p className="font-mono text-2xl font-bold text-white tabular-nums">
                                    {copy.receiptScreen.amountValue}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-3 py-3 text-xs font-bold text-[#062019]">
                                <Share2 className="h-3.5 w-3.5 shrink-0" />
                                <span>{copy.receiptScreen.shareLabel}</span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Home Indicator */}
                      <div
                        aria-hidden="true"
                        className="absolute bottom-2.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-white/20"
                      />
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
