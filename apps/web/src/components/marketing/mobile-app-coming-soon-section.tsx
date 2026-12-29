'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  Apple,
  BarChart3,
  BellRing,
  Building2,
  CheckCircle2,
  CreditCard,
  Home,
  Play,
  Receipt,
  Share2,
  Zap,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useLocale } from 'next-intl';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import {
  EIRADY_BOUNCE_SPRING,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionCounter,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

type FeatureTabId = 'overview' | 'payments' | 'receipts';
type UnitStatus = 'paid' | 'due' | 'late';

const TAB_ORDER: readonly FeatureTabId[] = ['overview', 'payments', 'receipts'];
const AUTO_CYCLE_MS = 5500;

interface UnitPreviewRow {
  code: string;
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
  portfolioMeta: string;
  collectedLabel: string;
  amount: string;
  currency: string;
  collectedRatio: string;
  trendDelta: string;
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
    syncNote: string;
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
  bottomTabs: readonly [string, string, string, string];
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
    greeting: 'مرحباً، أحمد',
    portfolioMeta: '12 وحدة نشطة',
    collectedLabel: 'المحصّل هذا الشهر',
    amount: '48,500',
    currency: 'ج.م',
    collectedRatio: '78%',
    trendDelta: '+14.2%',
    rows: [
      {
        code: '4B',
        unit: 'شقة 4B',
        amount: '8,000',
        statusLabel: 'مدفوع',
        status: 'paid',
      },
      {
        code: '2A',
        unit: 'شقة 2A',
        amount: '6,500',
        statusLabel: 'خلال 3 أيام',
        status: 'due',
      },
      {
        code: '7C',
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
      syncNote: 'تم ترحيل الدفعة تلقائياً للشهر المستحق',
    },
    receiptScreen: {
      heading: 'إيصال استلام إيجار',
      receiptNumber: '#1042',
      tenantLabel: 'المستأجر',
      tenantName: 'محمد طارق',
      unitValue: 'شقة 4B',
      paidLabel: 'مدفوع بالكامل',
      amountValue: '8,000 ج.م',
      shareLabel: 'مشاركة PDF عبر واتساب',
    },
    bottomTabs: ['الرئيسية', 'الوحدات', 'الدفعات', 'التقارير'],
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
    greeting: 'Welcome, Ahmed',
    portfolioMeta: '12 active units',
    collectedLabel: 'Collected this month',
    amount: '48,500',
    currency: 'EGP',
    collectedRatio: '78%',
    trendDelta: '+14.2%',
    rows: [
      {
        code: '4B',
        unit: 'Unit 4B',
        amount: '8,000',
        statusLabel: 'Paid',
        status: 'paid',
      },
      {
        code: '2A',
        unit: 'Unit 2A',
        amount: '6,500',
        statusLabel: 'In 3 days',
        status: 'due',
      },
      {
        code: '7C',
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
      syncNote: 'Automatically matched to oldest due month',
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
    bottomTabs: ['Home', 'Units', 'Payments', 'Reports'],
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

const BOTTOM_TAB_ICONS = [Home, Building2, CreditCard, BarChart3] as const;

const STATUS_AVATAR_STYLES: Record<UnitStatus, string> = {
  paid: 'bg-emerald-400/15 text-emerald-300',
  due: 'bg-amber-400/15 text-amber-300',
  late: 'bg-rose-400/15 text-rose-300',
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

  const sectionRef = React.useRef<HTMLElement>(null);
  const [activeTab, setActiveTab] = React.useState<FeatureTabId>('overview');
  const [isPaused, setIsPaused] = React.useState(false);

  // Auto-cycle preview screens unless hovered/paused or reduced motion is active
  React.useEffect(() => {
    if (reduce || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveTab((prev) => {
        const idx = TAB_ORDER.indexOf(prev);
        return TAB_ORDER[(idx + 1) % TAB_ORDER.length]!;
      });
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [reduce, isPaused]);

  // Subtle scroll-linked depth parallax on the phone
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const scrollPhoneY = useSpring(
    useTransform(scrollYProgress, [0, 1], [22, -22]),
    { stiffness: 120, damping: 24 },
  );

  // Interactive 3D tilt + cursor-reactive glass glare
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(25);
  const [isPhoneHovered, setIsPhoneHovered] = React.useState(false);

  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), {
    stiffness: 110,
    damping: 26,
    mass: 0.9,
  });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), {
    stiffness: 110,
    damping: 26,
    mass: 0.9,
  });

  const glassGlare = useMotionTemplate`radial-gradient(240px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.14), transparent 70%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    mx.set(px - 0.5);
    my.set(py - 0.5);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handlePointerLeave = () => {
    setIsPhoneHovered(false);
    mx.set(0);
    my.set(0);
    glareX.set(50);
    glareY.set(25);
  };

  const activeBottomTabIndex =
    activeTab === 'overview' ? 0 : activeTab === 'payments' ? 2 : 3;

  return (
    <section
      ref={sectionRef}
      id="mobile-app"
      aria-labelledby="mobile-app-title"
      className="scroll-mt-20 border-b border-border/80 bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <MotionReveal>
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="glass-dark-showcase relative overflow-hidden rounded-[2rem] px-6 py-12 text-white sm:px-12 sm:py-16 lg:px-16"
          >
            {/* Calm ambient emerald horizon glow */}
            <motion.div
              aria-hidden="true"
              animate={
                reduce
                  ? undefined
                  : { opacity: [0.38, 0.62, 0.38], scale: [1, 1.07, 1] }
              }
              transition={
                reduce
                  ? undefined
                  : { duration: 9, repeat: Infinity, ease: 'easeInOut' }
              }
              className="pointer-events-none absolute -bottom-36 end-[-5rem] h-[440px] w-[440px] rounded-full bg-emerald-500/20 blur-3xl print:hidden"
            />

            <div className="relative grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Editorial Copy + Interactive Feature Tabs */}
              <div className="space-y-8 lg:col-span-7">
                <div className="space-y-4">
                  <motion.p
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, ease: EIRADY_EASE }}
                    className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300/95 sm:text-sm"
                  >
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      {!reduce ? (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      ) : null}
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>{copy.statusLine}</span>
                  </motion.p>

                  <motion.h2
                    id="mobile-app-title"
                    initial={reduce ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.55,
                      delay: 0.06,
                      ease: EIRADY_EASE,
                    }}
                    className="font-display text-3xl font-bold leading-[1.15] tracking-tight sm:text-4xl lg:text-[2.75rem]"
                  >
                    <motion.span
                      animate={
                        reduce
                          ? undefined
                          : {
                              backgroundPosition: [
                                '0% 50%',
                                '100% 50%',
                                '0% 50%',
                              ],
                            }
                      }
                      transition={
                        reduce
                          ? undefined
                          : { duration: 7, repeat: Infinity, ease: 'linear' }
                      }
                      className="bg-linear-to-r from-white via-emerald-200 to-white bg-[length:200%_auto] bg-clip-text text-transparent"
                    >
                      {copy.title}
                    </motion.span>
                  </motion.h2>

                  <motion.p
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.55,
                      delay: 0.12,
                      ease: EIRADY_EASE,
                    }}
                    className="max-w-[50ch] text-sm leading-relaxed text-slate-300 sm:text-base"
                  >
                    {copy.subtitle}
                  </motion.p>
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
                          'group relative flex w-full items-start gap-3.5 overflow-hidden rounded-2xl px-4 py-3.5 text-start transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400/60',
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

                        {/* Auto-cycle progress indicator along bottom of active tab */}
                        {isActive && !reduce && !isPaused ? (
                          <motion.span
                            key={`progress-${activeTab}`}
                            aria-hidden="true"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: AUTO_CYCLE_MS / 1000,
                              ease: 'linear',
                            }}
                            className="pointer-events-none absolute inset-x-4 bottom-0 z-10 h-[2px] origin-left rounded-full bg-linear-to-r from-emerald-400/80 to-teal-300/80 rtl:origin-right"
                          />
                        ) : null}

                        <motion.span
                          key={isActive ? `${feature.id}-on` : feature.id}
                          initial={
                            isActive && !reduce ? { scale: 0.85, rotate: -10 } : false
                          }
                          animate={{ scale: 1, rotate: 0 }}
                          whileHover={reduce ? undefined : { scale: 1.1, rotate: -6 }}
                          transition={EIRADY_BOUNCE_SPRING}
                          className={cn(
                            'relative z-10 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                            isActive
                              ? 'bg-emerald-400/20 text-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.25)]'
                              : 'bg-white/[0.05] text-slate-400 group-hover:text-emerald-300',
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </motion.span>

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
                  <motion.div
                    role="button"
                    aria-disabled="true"
                    tabIndex={-1}
                    whileHover={reduce ? undefined : { y: -2 }}
                    transition={EIRADY_SPRING}
                    className="inline-flex cursor-not-allowed items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-white/85 transition-colors hover:border-white/20 select-none"
                  >
                    <Apple className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold">
                      {copy.appStoreName}
                    </span>
                    <span className="rounded-full bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {copy.soonLabel}
                    </span>
                  </motion.div>

                  <motion.div
                    role="button"
                    aria-disabled="true"
                    tabIndex={-1}
                    whileHover={reduce ? undefined : { y: -2 }}
                    transition={EIRADY_SPRING}
                    className="inline-flex cursor-not-allowed items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-white/85 transition-colors hover:border-white/20 select-none"
                  >
                    <Play className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold">
                      {copy.googlePlayName}
                    </span>
                    <span className="rounded-full bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {copy.soonLabel}
                    </span>
                  </motion.div>
                </div>
              </div>

              {/* Right Column: Flagship Titanium Floating Phone Centerpiece */}
              <div className="relative order-first flex items-center justify-center py-6 lg:order-none lg:col-span-5">
                {/* Soft rotating emerald aura ring behind phone */}
                <motion.div
                  aria-hidden="true"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={
                    reduce
                      ? undefined
                      : { duration: 20, repeat: Infinity, ease: 'linear' }
                  }
                  style={{
                    background:
                      'conic-gradient(from 0deg, rgba(16,185,129,0.42), rgba(45,212,191,0.08), transparent, rgba(52,211,153,0.36), rgba(16,185,129,0.42))',
                  }}
                  className="pointer-events-none absolute h-[340px] w-[340px] rounded-full opacity-60 blur-3xl sm:h-[410px] sm:w-[410px] print:hidden"
                />

                {/* Dual counter-rotating geometric orbit rings with glowing emerald satellites */}
                <motion.div
                  aria-hidden="true"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={
                    reduce
                      ? undefined
                      : { duration: 16, repeat: Infinity, ease: 'linear' }
                  }
                  className="pointer-events-none absolute h-[330px] w-[330px] rounded-full border border-emerald-400/15 sm:h-[370px] sm:w-[370px] print:hidden"
                >
                  <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-emerald-300 shadow-[0_0_12px_#34d399]" />
                </motion.div>

                <motion.div
                  aria-hidden="true"
                  animate={reduce ? undefined : { rotate: -360 }}
                  transition={
                    reduce
                      ? undefined
                      : { duration: 26, repeat: Infinity, ease: 'linear' }
                  }
                  className="pointer-events-none absolute h-[400px] w-[400px] rounded-full border border-dashed border-white/[0.08] sm:h-[450px] sm:w-[450px] print:hidden"
                >
                  <span className="absolute bottom-4 right-12 h-1.5 w-1.5 rounded-full bg-teal-300/80 shadow-[0_0_10px_#5eead4]" />
                </motion.div>

                {/* Grounded floor shadow synced with float physics */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    reduce
                      ? undefined
                      : { scale: [1, 0.86, 1], opacity: [0.7, 0.36, 0.7] }
                  }
                  transition={
                    reduce
                      ? undefined
                      : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="pointer-events-none absolute -bottom-1 h-10 w-52 rounded-full bg-black/75 blur-xl print:hidden"
                />

                {/* Stationary padded hit zone so tilt/float never shifts the hover bounds */}
                <div
                  onPointerMove={handlePointerMove}
                  onPointerEnter={() => setIsPhoneHovered(true)}
                  onPointerLeave={handlePointerLeave}
                  className="relative z-10 -m-6 p-6"
                >
                  <motion.div
                    style={reduce ? undefined : { y: scrollPhoneY }}
                  >
                    <div style={{ perspective: 1400 }}>
                      <motion.div
                        style={
                          reduce
                            ? undefined
                            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
                        }
                      >
                        <motion.div
                          animate={reduce ? undefined : { y: [0, -10, 0] }}
                          transition={
                            reduce
                              ? undefined
                              : {
                                  duration: 5.5,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }
                          }
                          className="relative"
                        >
                        {/* Physical Side Hardware Buttons */}
                        <span
                          aria-hidden="true"
                          className="absolute top-[74px] -left-[3px] h-5 w-[3px] rounded-l-xs bg-linear-to-b from-slate-400/60 via-slate-600/60 to-slate-400/60 print:hidden"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-[106px] -left-[3px] h-9 w-[3px] rounded-l-xs bg-linear-to-b from-slate-400/60 via-slate-600/60 to-slate-400/60 print:hidden"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-[150px] -left-[3px] h-9 w-[3px] rounded-l-xs bg-linear-to-b from-slate-400/60 via-slate-600/60 to-slate-400/60 print:hidden"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-[122px] -right-[3px] h-14 w-[3px] rounded-r-xs bg-linear-to-b from-slate-400/60 via-slate-600/60 to-slate-400/60 print:hidden"
                        />

                        {/* Machined Titanium Outer Chassis */}
                        <div className="rounded-[3rem] bg-linear-to-br from-[#596675] via-[#1c242e] to-[#3c4857] p-[3px] shadow-[0_38px_80px_-24px_rgba(0,0,0,0.85),0_12px_40px_-16px_rgba(16,185,129,0.28)]">
                          {/* Glossy Obsidian Bezel */}
                          <div
                            role="img"
                            aria-label={copy.phoneLabel}
                            className="relative flex aspect-[9/19.2] w-[262px] flex-col overflow-hidden rounded-[2.82rem] border-[7px] border-[#05080c] bg-linear-to-b from-[#0d1620] via-[#0a1119] to-[#080e15] ring-1 ring-white/10 sm:w-[284px]"
                          >
                            {/* Static diagonal glass sheen */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 z-20 bg-linear-to-br from-white/[0.08] via-transparent to-transparent"
                            />

                            {/* Periodic studio light sweep across phone glass */}
                            {!reduce ? (
                              <motion.div
                                aria-hidden="true"
                                animate={{ x: ['-150%', '220%'] }}
                                transition={{
                                  duration: 2.2,
                                  repeat: Infinity,
                                  repeatDelay: 4.5,
                                  ease: 'easeInOut',
                                }}
                                className="pointer-events-none absolute inset-y-0 z-20 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/[0.09] to-transparent print:hidden"
                              />
                            ) : null}

                            {/* Cursor-reactive studio glass glare */}
                            {!reduce ? (
                              <motion.div
                                aria-hidden="true"
                                style={{ background: glassGlare }}
                                animate={{ opacity: isPhoneHovered ? 1 : 0 }}
                                transition={{ duration: 0.25 }}
                                className="pointer-events-none absolute inset-0 z-20 print:hidden"
                              />
                            ) : null}

                            {/* Realistic iOS Status Bar + Camera-Lens Dynamic Island */}
                            <div
                              aria-hidden="true"
                              dir="ltr"
                              className="relative z-10 flex items-center justify-between px-5 pt-3 pb-1 text-[10px] font-bold text-white/80"
                            >
                              <span className="font-mono tabular-nums">
                                9:41
                              </span>

                              <motion.div
                                key={`island-${activeTab}`}
                                initial={reduce ? false : { width: 76 }}
                                animate={
                                  reduce ? undefined : { width: [76, 108, 76] }
                                }
                                transition={{
                                  duration: 0.9,
                                  times: [0, 0.35, 1],
                                  ease: EIRADY_EASE,
                                }}
                                className="absolute top-2.5 left-1/2 flex h-[20px] w-[76px] -translate-x-1/2 items-center justify-between rounded-full bg-black px-2 ring-1 ring-white/[0.06]"
                              >
                                <motion.span
                                  initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                                  animate={
                                    reduce
                                      ? { opacity: 0 }
                                      : { opacity: [0, 1, 0], scale: [0.5, 1, 0.5] }
                                  }
                                  transition={{ duration: 0.9 }}
                                  className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"
                                />
                                <span className="h-2 w-2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#3b82f6_0%,#0f1d36_50%,#03060a_100%)] opacity-80" />
                              </motion.div>

                              <div className="flex items-center gap-1.5">
                                <svg
                                  width="12"
                                  height="9"
                                  viewBox="0 0 16 11"
                                  fill="currentColor"
                                  className="text-white/80"
                                >
                                  <rect x="0" y="7" width="2.6" height="4" rx="0.8" />
                                  <rect x="4" y="5" width="2.6" height="6" rx="0.8" />
                                  <rect x="8" y="2.5" width="2.6" height="8.5" rx="0.8" />
                                  <rect x="12" y="0" width="2.6" height="11" rx="0.8" />
                                </svg>
                                <span className="flex items-center gap-[1px]">
                                  <span className="h-2.5 w-4.5 rounded-[3px] border border-white/50 p-[1.5px]">
                                    <span className="block h-full w-[85%] rounded-[1px] bg-white/90" />
                                  </span>
                                  <span className="h-1 w-[1.5px] rounded-r-xs bg-white/50" />
                                </span>
                              </div>
                            </div>

                            {/* Interactive App Screen Body */}
                            <div
                              aria-hidden="true"
                              className="flex-1 px-3.5 pt-3.5 pb-2"
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {activeTab === 'overview' ? (
                                  <motion.div
                                    key="screen-overview"
                                    initial={
                                      reduce
                                        ? false
                                        : { opacity: 0, y: 12, scale: 0.98 }
                                    }
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={
                                      reduce
                                        ? undefined
                                        : { opacity: 0, y: -10, scale: 0.98 }
                                    }
                                    transition={{
                                      duration: 0.28,
                                      ease: EIRADY_EASE,
                                    }}
                                    className="space-y-3"
                                  >
                                    {/* App Header with BrandLogoMark */}
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex min-w-0 items-center gap-2">
                                        <BrandLogoMark
                                          size="sm"
                                          className="h-7 w-7 rounded-lg"
                                        />
                                        <div className="min-w-0 leading-tight">
                                          <p className="truncate text-[11px] font-bold text-white">
                                            {copy.greeting}
                                          </p>
                                          <p className="truncate text-[9.5px] text-slate-400">
                                            {copy.portfolioMeta}
                                          </p>
                                        </div>
                                      </div>
                                      <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 tabular-nums">
                                        {copy.trendDelta}
                                      </span>
                                    </div>

                                    {/* Balance Card + Animated Sparkline */}
                                    <div className="space-y-2.5 rounded-2xl border border-emerald-400/25 bg-linear-to-br from-emerald-500/22 via-emerald-500/10 to-transparent p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                                      <div className="flex items-center justify-between text-[10.5px] text-emerald-100/80">
                                        <span>{copy.collectedLabel}</span>
                                        <span className="font-mono font-bold text-emerald-300 tabular-nums">
                                          {copy.collectedRatio}
                                        </span>
                                      </div>
                                      <div className="flex items-end justify-between gap-2">
                                        <div className="flex items-baseline gap-1">
                                          <MotionCounter
                                            value={copy.amount}
                                            className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums"
                                          />
                                          <span className="text-[11px] font-semibold text-emerald-200/85">
                                            {copy.currency}
                                          </span>
                                        </div>

                                        {/* Animated mini growth sparkline */}
                                        <svg
                                          viewBox="0 0 64 22"
                                          className="h-5 w-14 shrink-0 overflow-visible"
                                          fill="none"
                                        >
                                          <motion.path
                                            d="M 2 18 L 16 14 L 30 15 L 46 8 L 62 3"
                                            stroke="#34D399"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            initial={
                                              reduce
                                                ? { pathLength: 1 }
                                                : { pathLength: 0 }
                                            }
                                            animate={{ pathLength: 1 }}
                                            transition={{
                                              duration: reduce ? 0 : 0.9,
                                              ease: EIRADY_EASE,
                                            }}
                                          />
                                          <motion.circle
                                            cx="62"
                                            cy="3"
                                            r="2.5"
                                            fill="#6EE7B7"
                                            animate={
                                              reduce
                                                ? undefined
                                                : {
                                                    r: [2.5, 4, 2.5],
                                                    opacity: [1, 0.5, 1],
                                                  }
                                            }
                                            transition={
                                              reduce
                                                ? undefined
                                                : {
                                                    duration: 2.2,
                                                    repeat: Infinity,
                                                    ease: 'easeInOut',
                                                  }
                                            }
                                          />
                                        </svg>
                                      </div>

                                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                        <motion.div
                                          initial={
                                            reduce
                                              ? { width: '78%' }
                                              : { width: 0 }
                                          }
                                          animate={{ width: '78%' }}
                                          transition={{
                                            duration: reduce ? 0 : 0.85,
                                            ease: EIRADY_EASE,
                                          }}
                                          className="relative h-full overflow-hidden rounded-full bg-linear-to-r from-emerald-500 to-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                                        >
                                          {!reduce ? (
                                            <motion.span
                                              aria-hidden="true"
                                              animate={{ x: ['-120%', '240%'] }}
                                              transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                repeatDelay: 1.8,
                                                ease: 'easeInOut',
                                              }}
                                              className="absolute inset-y-0 w-1/2 bg-linear-to-r from-transparent via-white/60 to-transparent"
                                            />
                                          ) : null}
                                        </motion.div>
                                      </div>
                                    </div>

                                    {/* Unit Status Rows */}
                                    <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3">
                                      {copy.rows.map((row, idx) => (
                                        <motion.div
                                          key={row.unit}
                                          initial={
                                            reduce
                                              ? false
                                              : {
                                                  opacity: 0,
                                                  x: isArabic ? 10 : -10,
                                                }
                                          }
                                          animate={{ opacity: 1, x: 0 }}
                                          transition={{
                                            duration: 0.35,
                                            ease: EIRADY_EASE,
                                            delay: reduce ? 0 : 0.08 * idx,
                                          }}
                                          className="flex items-center justify-between gap-2 py-2.5 text-[11px]"
                                        >
                                          <div className="flex min-w-0 items-center gap-2">
                                            <span
                                              className={cn(
                                                'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[9.5px] font-bold',
                                                STATUS_AVATAR_STYLES[
                                                  row.status
                                                ],
                                              )}
                                            >
                                              {row.code}
                                            </span>
                                            <span className="truncate font-semibold text-white">
                                              {row.unit}
                                            </span>
                                          </div>
                                          <div className="flex shrink-0 items-center gap-2">
                                            <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                                              {row.amount}
                                            </span>
                                            <span
                                              className={cn(
                                                'text-[10px] font-semibold',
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
                                      reduce
                                        ? false
                                        : { opacity: 0, y: 12, scale: 0.98 }
                                    }
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={
                                      reduce
                                        ? undefined
                                        : { opacity: 0, y: -10, scale: 0.98 }
                                    }
                                    transition={{
                                      duration: 0.28,
                                      ease: EIRADY_EASE,
                                    }}
                                    className="space-y-3.5 pt-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <p className="text-xs font-bold text-white">
                                        {copy.paymentScreen.heading}
                                      </p>
                                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                                        <Zap className="h-3.5 w-3.5" />
                                      </span>
                                    </div>

                                    <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5">
                                      <div className="space-y-0.5">
                                        <p className="text-[10px] text-slate-400">
                                          {copy.paymentScreen.unitLabel}
                                        </p>
                                        <p className="text-xs font-semibold text-white">
                                          {copy.paymentScreen.unitValue}
                                        </p>
                                      </div>
                                      <div className="h-px bg-white/[0.07]" />
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="space-y-0.5">
                                          <p className="text-[10px] text-slate-400">
                                            {copy.paymentScreen.amountLabel}
                                          </p>
                                          <p className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
                                            {copy.paymentScreen.amountValue}
                                          </p>
                                        </div>
                                        <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-semibold text-slate-200">
                                          {copy.paymentScreen.methodValue}
                                        </span>
                                      </div>
                                    </div>

                                    <motion.div
                                      initial={
                                        reduce
                                          ? false
                                          : { scale: 0.92, opacity: 0 }
                                      }
                                      animate={{ scale: 1, opacity: 1 }}
                                      transition={{
                                        ...EIRADY_BOUNCE_SPRING,
                                        delay: reduce ? 0 : 0.14,
                                      }}
                                      className="space-y-1 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-3 text-center"
                                    >
                                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-200">
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                                        <span>
                                          {copy.paymentScreen.confirmLabel}
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-emerald-100/70">
                                        {copy.paymentScreen.syncNote}
                                      </p>
                                    </motion.div>
                                  </motion.div>
                                ) : (
                                  <motion.div
                                    key="screen-receipts"
                                    initial={
                                      reduce
                                        ? false
                                        : { opacity: 0, y: 12, scale: 0.98 }
                                    }
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={
                                      reduce
                                        ? undefined
                                        : { opacity: 0, y: -10, scale: 0.98 }
                                    }
                                    transition={{
                                      duration: 0.28,
                                      ease: EIRADY_EASE,
                                    }}
                                    className="space-y-3.5 pt-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <p className="text-xs font-bold text-white">
                                        {copy.receiptScreen.heading}
                                      </p>
                                      <span className="font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                                        {copy.receiptScreen.receiptNumber}
                                      </span>
                                    </div>

                                    <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-slate-400">
                                          {copy.receiptScreen.tenantLabel}
                                        </span>
                                        <span className="font-semibold text-white">
                                          {copy.receiptScreen.tenantName}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-slate-400">
                                          {copy.receiptScreen.unitValue}
                                        </span>
                                        <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                          {copy.receiptScreen.paidLabel}
                                        </span>
                                      </div>
                                      <div className="border-t border-dashed border-white/15 pt-2.5 text-center">
                                        <p className="font-mono text-2xl font-bold text-white tabular-nums">
                                          {copy.receiptScreen.amountValue}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-emerald-400 px-3 py-2.5 text-[11.5px] font-bold text-[#062019]">
                                      {!reduce ? (
                                        <motion.span
                                          aria-hidden="true"
                                          animate={{ x: ['-130%', '230%'] }}
                                          transition={{
                                            duration: 1.6,
                                            repeat: Infinity,
                                            repeatDelay: 2.2,
                                            ease: 'easeInOut',
                                          }}
                                          className="pointer-events-none absolute inset-y-0 w-1/2 bg-linear-to-r from-transparent via-white/40 to-transparent"
                                        />
                                      ) : null}
                                      <Share2 className="relative z-10 h-3.5 w-3.5 shrink-0" />
                                      <span className="relative z-10">
                                        {copy.receiptScreen.shareLabel}
                                      </span>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {/* Frosted Native iOS Bottom Tab Bar + Home Indicator */}
                            <div
                              aria-hidden="true"
                              className="relative mt-auto border-t border-white/[0.07] bg-[#080f17]/90 px-3 pt-2 pb-4 backdrop-blur"
                            >
                              <div className="grid grid-cols-4 gap-1">
                                {copy.bottomTabs.map((label, idx) => {
                                  const TabIcon = BOTTOM_TAB_ICONS[idx]!;
                                  const isTabActive =
                                    idx === activeBottomTabIndex;
                                  return (
                                    <div
                                      key={label}
                                      className={cn(
                                        'flex flex-col items-center gap-0.5 text-[8.5px] font-semibold transition-colors',
                                        isTabActive
                                          ? 'text-emerald-400'
                                          : 'text-slate-500',
                                      )}
                                    >
                                      <TabIcon className="h-3.5 w-3.5" />
                                      <span className="truncate">{label}</span>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="absolute bottom-1.5 left-1/2 h-[3.5px] w-20 -translate-x-1/2 rounded-full bg-white/25" />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                      </motion.div>
                    </div>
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
