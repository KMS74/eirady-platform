'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Lock,
  MessageCircle,
  Receipt,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import {
  AnimatedValue,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionCard,
  MotionReveal,
  MotionStagger,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ComparisonMode = 'eirady' | 'manual';
type BenefitId = 'collection' | 'profit' | 'trust' | 'time';

const UNIT_PRESETS = [3, 10, 25, 50] as const;

interface BenefitCardCopy {
  id: BenefitId;
  title: string;
  metric: string;
  description: string;
}

interface WhyEiradyCopy {
  badge: string;
  title: string;
  subtitle: string;
  toggleLabel: string;
  manualTab: string;
  eiradyTab: string;
  manualTitle: string;
  manualBadge: string;
  manualItems: readonly { label: string; problem: string }[];
  eiradyTitle: string;
  eiradyBadge: string;
  eiradyItems: readonly { label: string; value: string; status: string }[];
  benefitsHeading: string;
  benefits: readonly [
    BenefitCardCopy,
    BenefitCardCopy,
    BenefitCardCopy,
    BenefitCardCopy,
  ];
  estimatorTitle: string;
  estimatorSubtitle: string;
  unitsLabel: string;
  unitWord: string;
  schedulesStat: string;
  hoursSavedStat: string;
  hoursUnit: string;
  clarityStat: string;
  clarityValue: string;
  ctaGuest: string;
  ctaAuth: string;
}

const COPY: Record<SupportedLocale, WhyEiradyCopy> = {
  ar: {
    badge: 'لماذا إيرادي',
    title: 'إدارة إيجارية منظّمة ورؤية مالية دقيقة',
    subtitle:
      'انتقل من المتابعة اليدوية المتفرقة إلى سجل مالي موحّد يربط عقودك، تحصيلاتك، وصافي عائدك في مكان واحد.',
    toggleLabel: 'قارن بين الطريقة التقليدية وإيرادي',
    manualTab: 'الطريقة التقليدية (Excel وواتساب)',
    eiradyTab: 'باستخدام إيرادي',
    manualTitle: 'يوم عادي بدون إيرادي',
    manualBadge: 'مجهود يدوي + أخطاء متكررة',
    manualItems: [
      {
        label: 'تحويل إنستاباي على واتساب بدون ربط بالقسط',
        problem: 'تضطر لمراجعة الشات لمعرفة هل السداد لمارس أم أبريل',
      },
      {
        label: 'خلط مبلغ التأمين مع إيرادات الإيجار في شيت واحد',
        problem: 'أرباحك تبدو أعلى من الحقيقة وتتفاجأ عند رد التأمين',
      },
      {
        label: 'نسيان متابعة القسط المتأخر أو الدفعة الجزئية',
        problem: 'متأخرات تتراكم شهراً بعد شهر بدون تنبيه واضح',
      },
      {
        label: 'تعديل خاطئ في معادلة Excel بدون سجل مراجعة',
        problem: 'صعوبة إثبات الرصيد أمام المستأجر أو الشركاء',
      },
    ],
    eiradyTitle: 'نفس المحفظة داخل إيرادي',
    eiradyBadge: 'تلقائي ومطابق 100%',
    eiradyItems: [
      {
        label: 'دفعة 16,000 ج.م — شقة 4B',
        value: 'سداد مارس + أبريل تلقائياً',
        status: 'توزيع FIFO',
      },
      {
        label: 'خزنة التأمين المنفصلة',
        value: '12,000 ج.م معزول عن الأرباح',
        status: 'أمانة محمية',
      },
      {
        label: 'تنبيه صباحي تلقائي',
        value: '2 قسط مستحق خلال 3 أيام',
        status: 'متابعة فورية',
      },
      {
        label: 'إيصال PDF + واتساب بضغطة',
        value: 'سند تحصيل رسمي جاهز للإرسال',
        status: 'سجل موثق',
      },
    ],
    benefitsHeading: '4 فوائد ملموسة يشعر بها مالك العقار من الأسبوع الأول',
    benefits: [
      {
        id: 'collection',
        title: 'صفر أقساط منسية أو متأخرات ضائعة',
        metric: '100% تتبع تلقائي',
        description:
          'يتولد جدول الإيجار الشهري تلقائياً فور تسجيل العقد، مع تنبيهات فورية للأقساط المستحقة والمتأخرة.',
      },
      {
        id: 'profit',
        title: 'اعرف صافي ربح كل عقار بدقة حقيقية',
        metric: 'إيراد − مصروفات',
        description:
          'مع فصل التأمينات وتسجيل مصروفات الصيانة لكل عقار، ترى صافي العائد الحقيقي لحظياً.',
      },
      {
        id: 'trust',
        title: 'احترافية وثقة كاملة أمام المستأجر والشركاء',
        metric: 'إيصالات PDF وواتساب',
        description:
          'أرسل إيصال سداد منظم بعد كل دفعة مع كشف حساب واضح يمنع أي خلاف على المبالغ المتبقية.',
      },
      {
        id: 'time',
        title: 'وفّر ساعات كل أسبوع بدون حسابات معقدة',
        metric: '+5 ساعات/أسبوع',
        description:
          'لا حاجة لإعادة إدخال الأرقام في شيتات متعددة — 6 تقارير مالية وتصدير Excel جاهز بضغطة واحدة.',
      },
    ],
    estimatorTitle: 'شاهد أثر إيرادي على حجم محفظتك',
    estimatorSubtitle: 'اختر عدد وحداتك الإيجارية لترى كيف يبسط إيرادي عملك شهرياً:',
    unitsLabel: 'عدد الوحدات الإيجارية',
    unitWord: 'وحدة',
    schedulesStat: 'قسط يُولَّد ويتابع تلقائياً / شهر',
    hoursSavedStat: 'وقت مُوفَّر شهرياً',
    hoursUnit: 'ساعة',
    clarityStat: 'فصل التأمين والتقارير',
    clarityValue: '100% تلقائي',
    ctaGuest: 'جرّب إيرادي مجاناً الآن',
    ctaAuth: 'انتقل إلى لوحة التحكم',
  },
  en: {
    badge: 'Why Eirady',
    title: 'Structured rental operations and clear financial visibility',
    subtitle:
      'Move from fragmented manual tracking to one unified ledger connecting leases, rent collection, and net cash flow.',
    toggleLabel: 'Compare manual tracking vs Eirady',
    manualTab: 'Manual Way (Excel & WhatsApp)',
    eiradyTab: 'With Eirady',
    manualTitle: 'A typical week without Eirady',
    manualBadge: 'Manual effort & silent errors',
    manualItems: [
      {
        label: 'InstaPay screenshot buried in WhatsApp chats',
        problem: 'Hard to remember whether it covered March arrears or April rent',
      },
      {
        label: 'Security deposits mixed into monthly rent totals',
        problem: 'Inflates monthly profit and creates surprises on move-out day',
      },
      {
        label: 'Missed partial payments & overdue follow-ups',
        problem: 'Unpaid balances silently pile up without morning alerts',
      },
      {
        label: 'Broken spreadsheet formula with no audit trail',
        problem: 'Painful disputes with tenants, co-owners, or accountants',
      },
    ],
    eiradyTitle: 'The same portfolio inside Eirady',
    eiradyBadge: 'Automated & 100% reconciled',
    eiradyItems: [
      {
        label: '16,000 EGP payment — Unit 4B',
        value: 'Auto-clears March arrears + April rent',
        status: 'FIFO Split',
      },
      {
        label: 'Isolated Deposit Vault',
        value: '12,000 EGP kept strictly off profit',
        status: 'Protected',
      },
      {
        label: 'Automated Morning Alert',
        value: '2 installments due within 3 days',
        status: 'Proactive',
      },
      {
        label: '1-Tap PDF & WhatsApp Receipt',
        value: 'Official payment confirmation ready',
        status: 'Audit Trail',
      },
    ],
    benefitsHeading: '4 tangible benefits property owners feel in the first week',
    benefits: [
      {
        id: 'collection',
        title: 'Zero missed rent or forgotten arrears',
        metric: '100% auto-tracked',
        description:
          'Monthly rent schedules generate automatically on lease creation, backed by due-soon and overdue alerts.',
      },
      {
        id: 'profit',
        title: 'Know your real net profit per building',
        metric: 'Rent − Expenses',
        description:
          'With deposits isolated and maintenance expenses logged per property, you see true cash flow instantly.',
      },
      {
        id: 'trust',
        title: 'Professional clarity with tenants & partners',
        metric: 'PDF & WhatsApp',
        description:
          'Send a clean receipt after every payment and keep a transparent ledger that eliminates balance disputes.',
      },
      {
        id: 'time',
        title: 'Save hours every week with zero manual math',
        metric: '5+ hrs saved/wk',
        description:
          'Stop copying numbers between sheets — get 6 ready-made financial reports and Excel exports in one click.',
      },
    ],
    estimatorTitle: 'See Eirady’s impact on your portfolio size',
    estimatorSubtitle: 'Pick your rental unit count to preview what Eirady automates every month:',
    unitsLabel: 'Your rental units',
    unitWord: 'units',
    schedulesStat: 'schedules auto-generated & tracked / mo',
    hoursSavedStat: 'estimated time saved / mo',
    hoursUnit: 'hrs',
    clarityStat: 'deposit isolation & reports',
    clarityValue: '100% auto',
    ctaGuest: 'Start Free with Eirady',
    ctaAuth: 'Open Your Dashboard',
  },
};

const BENEFIT_ICONS: Record<
  BenefitId,
  React.ComponentType<{ className?: string }>
> = {
  collection: BellRing,
  profit: TrendingUp,
  trust: Receipt,
  time: Clock,
};

export interface WhyEiradySectionProps {
  isAuthenticated: boolean;
}

export function WhyEiradySection({ isAuthenticated }: WhyEiradySectionProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = COPY[locale];
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const [mode, setMode] = React.useState<ComparisonMode>('eirady');
  const [selectedUnits, setSelectedUnits] = React.useState<number>(10);

  const estimatedHoursSaved = Math.max(4, Math.round(selectedUnits * 0.75 + 2));

  return (
    <section
      id="why-eirady"
      className="scroll-mt-20 border-b border-border/80 bg-background py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <MotionReveal className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold text-brand">{copy.badge}</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-[2.15rem]">
            {copy.title}
          </h2>
          <p className="mx-auto max-w-[56ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </MotionReveal>

        {/* Interactive Before vs After Visual Illustration */}
        <MotionReveal delay={0.06}>
          <div className="overflow-hidden rounded-2xl border border-border/85 bg-card p-5 shadow-xs sm:p-7">
            {/* Switcher Bar */}
            <div className="flex flex-col items-center justify-between gap-4 border-b border-border/75 pb-5 sm:flex-row">
              <div
                role="tablist"
                aria-label={copy.toggleLabel}
                className="grid w-full grid-cols-2 rounded-xl border border-border bg-muted/55 p-1 sm:inline-flex sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'manual'}
                  onClick={() => setMode('manual')}
                  className={cn(
                    'relative flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
                    mode === 'manual'
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {mode === 'manual' ? (
                    <motion.span
                      layoutId="why-comparison-pill"
                      transition={EIRADY_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-card shadow-xs ring-1 ring-rose-500/25 dark:bg-background"
                    />
                  ) : null}
                  <FileSpreadsheet
                    className={cn(
                      'relative z-10 h-4 w-4 shrink-0',
                      mode === 'manual'
                        ? 'text-rose-500'
                        : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 truncate">{copy.manualTab}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'eirady'}
                  onClick={() => setMode('eirady')}
                  className={cn(
                    'relative flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
                    mode === 'eirady'
                      ? 'text-brand-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {mode === 'eirady' ? (
                    <motion.span
                      layoutId="why-comparison-pill"
                      transition={EIRADY_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-brand shadow-xs"
                    />
                  ) : null}
                  <ShieldCheck
                    className="relative z-10 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="relative z-10 truncate">{copy.eiradyTab}</span>
                </button>
              </div>

              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  mode === 'eirady'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
                )}
              >
                {mode === 'eirady' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {mode === 'eirady' ? copy.eiradyBadge : copy.manualBadge}
                </span>
              </span>
            </div>

            {/* Animated Interactive Board */}
            <div className="mt-6">
              <AnimatePresence mode="wait" initial={false}>
                {mode === 'manual' ? (
                  <motion.div
                    key="comparison-manual"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: EIRADY_EASE }}
                    className="grid gap-4 md:grid-cols-2"
                  >
                    {copy.manualItems.map((item, idx) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: idx * 0.05,
                          duration: 0.3,
                          ease: EIRADY_EASE,
                        }}
                        className="flex items-start gap-3.5 rounded-xl border border-rose-500/20 bg-rose-500/4 p-4 dark:bg-rose-500/6"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400">
                          {idx === 0 ? (
                            <MessageCircle className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="font-display text-sm font-bold text-foreground">
                            {item.label}
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {item.problem}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="comparison-eirady"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: EIRADY_EASE }}
                    className="grid gap-4 md:grid-cols-2"
                  >
                    {copy.eiradyItems.map((item, idx) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: idx * 0.05,
                          duration: 0.3,
                          ease: EIRADY_EASE,
                        }}
                        className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 dark:bg-emerald-500/8"
                      >
                        <div className="flex items-start gap-3.5">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            {idx === 1 ? (
                              <Lock className="h-4 w-4" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <p className="font-display text-sm font-bold text-foreground">
                              {item.label}
                            </p>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {item.value}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {item.status}
                        </span>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </MotionReveal>

        {/* 4 Landlord Benefit Pillars */}
        <div className="space-y-5">
          <MotionReveal>
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {copy.benefitsHeading}
            </h3>
          </MotionReveal>

          <MotionStagger
            stagger={0.08}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {copy.benefits.map((benefit) => {
              const Icon = BENEFIT_ICONS[benefit.id];
              return (
                <MotionCard key={benefit.id}>
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-border/85 bg-card p-5 shadow-xs transition-colors hover:border-brand/40">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/12 text-brand transition-transform duration-300 group-hover/mcard:scale-105 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                          {benefit.metric}
                        </span>
                      </div>
                      <h4 className="font-display text-base font-bold leading-snug text-foreground">
                        {benefit.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {benefit.description}
                      </p>
                    </div>
                  </article>
                </MotionCard>
              );
            })}
          </MotionStagger>
        </div>

        {/* Interactive Portfolio Impact Estimator */}
        <MotionReveal delay={0.08}>
          <div className="glass-dark-showcase relative overflow-hidden rounded-2xl p-6 text-white sm:p-8">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                    {copy.estimatorTitle}
                  </h3>
                  <p className="text-xs leading-relaxed text-emerald-100/80 sm:text-sm">
                    {copy.estimatorSubtitle}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.unitsLabel}</span>
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {UNIT_PRESETS.map((count) => {
                      const active = selectedUnits === count;
                      return (
                        <motion.button
                          key={count}
                          type="button"
                          aria-pressed={active}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedUnits(count)}
                          className={cn(
                            'relative rounded-xl border px-2 py-2.5 text-center font-mono text-xs font-bold tabular-nums transition-colors sm:text-sm',
                            active
                              ? 'border-emerald-400 bg-emerald-400 text-[#062019] shadow-sm'
                              : 'border-white/15 bg-white/6 text-emerald-50 hover:border-emerald-400/50 hover:bg-white/10',
                          )}
                        >
                          {count}{' '}
                          <span className="font-sans text-[10px] font-semibold">
                            {copy.unitWord}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
                <div className="rounded-xl border border-white/12 bg-white/6 p-4">
                  <AnimatedValue
                    valueKey={`sched-${selectedUnits}`}
                    className="font-mono text-2xl font-bold text-emerald-300 tabular-nums sm:text-3xl"
                  >
                    {selectedUnits}
                  </AnimatedValue>
                  <p className="mt-1.5 text-xs leading-snug text-emerald-100/80">
                    {copy.schedulesStat}
                  </p>
                </div>

                <div className="rounded-xl border border-white/12 bg-white/6 p-4">
                  <div className="flex items-baseline gap-1.5">
                    <AnimatedValue
                      valueKey={`hrs-${estimatedHoursSaved}`}
                      className="font-mono text-2xl font-bold text-white tabular-nums sm:text-3xl"
                    >
                      +{estimatedHoursSaved}
                    </AnimatedValue>
                    <span className="text-xs font-semibold text-emerald-200">
                      {copy.hoursUnit}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-snug text-emerald-100/80">
                    {copy.hoursSavedStat}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-emerald-400/25 bg-emerald-500/12 p-4">
                  <div>
                    <p className="font-display text-lg font-bold text-emerald-300">
                      {copy.clarityValue}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-emerald-100/85">
                      {copy.clarityStat}
                    </p>
                  </div>
                  <Button
                    render={
                      <Link
                        href={isAuthenticated ? '/dashboard' : '/register'}
                      />
                    }
                    nativeButton={false}
                    size="sm"
                    className="mt-3 h-9 w-full gap-1.5 bg-emerald-400 text-xs font-bold text-[#062019] hover:bg-emerald-300"
                  >
                    <span>
                      {isAuthenticated ? copy.ctaAuth : copy.ctaGuest}
                    </span>
                    <DirectionalArrow className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
