'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  CheckCircle2,
  GitBranch,
  History,
  Lock,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from 'next-intl';
import {
  AnimatedValue,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

type EngineTabKey = 'split' | 'deposits' | 'corrections';

const PRESET_AMOUNTS = [10000, 16000, 22000] as const;
const OVERDUE_MARCH = 4000;
const CURRENT_APRIL = 12000;

function formatAmount(amount: number, locale: SupportedLocale): string {
  const formatted = new Intl.NumberFormat('en-US').format(amount);
  return locale === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
}

interface EngineTabContent {
  label: string;
  heading: string;
  summary: string;
  points: readonly string[];
}

interface EngineCopy {
  title: string;
  subtitle: string;
  tryAmountLabel: string;
  tabs: Record<EngineTabKey, EngineTabContent>;
}

const COPY: Record<SupportedLocale, EngineCopy> = {
  ar: {
    title: '3 مميزات تحميك من أخطاء الحسابات اليومية',
    subtitle:
      'قواعد ذكية شغالة تلقائياً جوه إيرادي عشان أرقامك تفضل مظبوطة من غير ما تحتاج تكون محاسب.',
    tryAmountLabel: 'جرّب تسجيل دفعة وشوف التوزيع التلقائي:',
    tabs: {
      split: {
        label: 'توزيع الدفعة تلقائياً',
        heading: 'أي دفعة بتسدّد الشهر الأقدم الأول من غير حسابات يدوية',
        summary:
          'سواء المستأجر دفع جزء من الإيجار أو دفع أكتر من شهر مرة واحدة، إيرادي بيوزّع الفلوس تلقائياً على الشهور الأقدم الأول ويحفظ أي زيادة كرصيد مقدّم.',
        points: [
          'يسدّد المتأخرات القديمة قبل الشهر الحالي تلقائياً',
          'يدعم الدفع الجزئي وكل طرق الدفع (كاش، إنستاباي، تحويل)',
          'يحفظ أي فلوس زيادة للشهر الجاي من غير ما تضيع',
        ],
      },
      deposits: {
        label: 'فصل مبلغ التأمين',
        heading: 'فلوس التأمين منفصلة تماماً عن الإيجار وصافي الربح',
        summary:
          'مبلغ التأمين أمانة للمستأجر مش ربح — عشان كده إيرادي بيحسب التأمين لوحده مع تسجيل أي خصم للصيانة والمبلغ اللي هيرجع للمستأجر عند الإخلاء.',
        points: [
          'ما بيخلطش التأمين بأرباحك الشهرية أبداً',
          'توثيق واضح لأي خصم صيانة مع صورة الفاتورة',
          'تعرف بالظبط كام هيرجع للمستأجر وقت انتهاء العقد',
        ],
      },
      corrections: {
        label: 'إلغاء الأخطاء بأمان',
        heading: 'غلطت في رقم دفعة؟ الغيها بأمان من غير ما تمسح السجل',
        summary:
          'بدل المسح اللي بيلخبط الحسابات، إيرادي بيخليك تلغي أي دفعة غلط مع كتابة السبب ويرجّع الشهور غير مدفوعة تلقائياً.',
        points: [
          'يحفظ الدفعة القديمة وسبب الإلغاء والتاريخ',
          'يرجّع حالة الشهور تلقائياً في نفس اللحظة',
          'مريح وواضح لو بتشارك الحسابات مع شركاء أو محاسب',
        ],
      },
    },
  },
  en: {
    title: '3 built-in rules that prevent everyday rent mistakes',
    subtitle:
      'Simple automatic checks keep every tenant balance clear without needing any accounting background.',
    tryAmountLabel: 'Try recording a payment to see how it splits automatically:',
    tabs: {
      split: {
        label: 'Auto Payment Split',
        heading: 'Every payment pays the oldest unpaid month first — automatically',
        summary:
          'Whether a tenant pays part of a month or pays for several months at once, Eirady applies the money in order and saves any extra as an advance balance.',
        points: [
          'Pays off late months before covering the current month',
          'Works smoothly for partial payments, cash, and transfers',
          'Saves any extra payment safely for next month',
        ],
      },
      deposits: {
        label: 'Separate Deposit',
        heading: 'Security deposits never mix with your monthly rent profit',
        summary:
          'A security deposit belongs to the tenant, not your profit — Eirady tracks deposits, repair deductions, and move-out refunds separately from your rent.',
        points: [
          'Never makes your monthly profit look artificially high',
          'Clear record of repair deductions with attached receipts',
          'Know the exact refund amount on move-out day',
        ],
      },
      corrections: {
        label: 'Safe Undo',
        heading: 'Typed the wrong amount? Cancel it safely without losing history',
        summary:
          'Instead of deleting records and breaking balances, Eirady cancels the wrong payment with a short note and automatically re-opens the affected months.',
        points: [
          'Keeps the original payment, cancel reason, and date',
          'Automatically updates unpaid month balances right away',
          'Clear transparency when sharing records with co-owners',
        ],
      },
    },
  },
};

function EngineCanvasShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[20px] border border-emerald-400/20 bg-linear-to-b from-[#0E2620] via-[#091A16] to-[#06120F] p-5 text-white shadow-[0_24px_60px_-22px_rgba(6,24,20,0.62)] ring-1 ring-inset ring-white/[0.06] sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(167,243,208,0.11)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_90%_85%_at_50%_50%,#000_30%,transparent_100%)]"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function HighCraftFifoVisual({
  incomingAmount,
  marchApplied,
  aprilApplied,
  aprilRemaining,
  advanceCredit,
  locale,
}: {
  incomingAmount: number;
  marchApplied: number;
  aprilApplied: number;
  aprilRemaining: number;
  advanceCredit: number;
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';
  const textDir = isAr ? 'rtl' : 'ltr';
  const marchPct = Math.round((marchApplied / OVERDUE_MARCH) * 100);
  const aprilPct = Math.round((aprilApplied / CURRENT_APRIL) * 100);
  const aprilFull = aprilRemaining === 0;
  const hasCredit = advanceCredit > 0;

  return (
    <EngineCanvasShell>
      <div dir="ltr" className="relative grid items-center gap-4 sm:grid-cols-[0.88fr_1.45fr] sm:gap-6">
        {/* Desktop Animated Branching Conduits */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 240"
          preserveAspectRatio="none"
          fill="none"
          className="pointer-events-none absolute left-[35%] top-0 hidden h-full w-[12%] sm:block"
        >
          <motion.path
            d="M 0 120 C 55 120, 60 38, 120 38"
            stroke="#34D399"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            animate={{ strokeDashoffset: [0, -24] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M 0 120 L 120 120"
            stroke={aprilFull ? '#34D399' : '#FBBF24'}
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            animate={{ strokeDashoffset: [0, -24] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M 0 120 C 55 120, 60 202, 120 202"
            stroke={hasCredit ? '#FBBF24' : '#64748B'}
            strokeDasharray="5 5"
            strokeLinecap="round"
            animate={{
              strokeOpacity: hasCredit ? 0.95 : 0.28,
              strokeWidth: hasCredit ? 2.5 : 1.5,
              strokeDashoffset: hasCredit ? [0, -20] : 0,
            }}
            transition={{
              strokeDashoffset: hasCredit
                ? { duration: 1.2, repeat: Infinity, ease: 'linear' }
                : { duration: 0.25 },
            }}
          />
        </svg>

        {/* Source Node: Incoming Payment */}
        <div
          dir={textDir}
          className="relative flex flex-col items-center justify-center rounded-2xl border border-emerald-400/45 bg-emerald-950/65 p-4 text-center shadow-[0_0_28px_-10px_rgba(52,211,153,0.4)] backdrop-blur-md"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35">
            <Wallet className="h-5 w-5" />
          </span>
          <p className="mt-2.5 text-[11px] font-semibold text-emerald-200/85">
            {isAr ? 'الدفعة المسجّلة' : 'Recorded Payment'}
          </p>
          <AnimatedValue
            valueKey={incomingAmount}
            className="mt-1 font-mono text-xl font-bold text-white tabular-nums"
          >
            {formatAmount(incomingAmount, locale)}
          </AnimatedValue>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
            <GitBranch className="h-3 w-3" />
            <span>{isAr ? 'توزيع تلقائي (الأقدم أولاً)' : 'Auto (Oldest First)'}</span>
          </span>
        </div>

        {/* 3 Allocation Target Buckets */}
        <div dir={textDir} className="space-y-2.5">
          {/* Bucket 1: March Arrears */}
          <div className="rounded-xl border border-emerald-400/40 bg-white/[0.045] p-3 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                {isAr ? '1. متبقي مارس (4,000)' : '1. March Late Rent (4,000)'}
              </span>
              <span className="font-mono font-bold text-emerald-300 tabular-nums">
                {formatAmount(marchApplied, locale)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={false}
                  animate={{ width: `${marchPct}%` }}
                  transition={EIRADY_SPRING}
                  className="h-full rounded-full bg-linear-to-r from-emerald-500 to-emerald-300"
                />
              </div>
              <span className="shrink-0 text-[10.5px] font-semibold text-emerald-300">
                {isAr ? '✓ مغلق' : '✓ Closed'}
              </span>
            </div>
          </div>

          {/* Bucket 2: April Rent */}
          <div
            className={cn(
              'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
              aprilFull
                ? 'border-emerald-400/40 bg-white/[0.045]'
                : 'border-amber-400/45 bg-amber-950/25',
            )}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                {isAr ? '2. إيجار أبريل (12,000)' : '2. April Rent (12,000)'}
              </span>
              <span
                className={cn(
                  'font-mono font-bold tabular-nums',
                  aprilFull ? 'text-emerald-300' : 'text-amber-300',
                )}
              >
                {formatAmount(aprilApplied, locale)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={false}
                  animate={{ width: `${aprilPct}%` }}
                  transition={EIRADY_SPRING}
                  className={cn(
                    'h-full rounded-full transition-colors',
                    aprilFull
                      ? 'bg-linear-to-r from-emerald-500 to-emerald-300'
                      : 'bg-linear-to-r from-amber-500 to-amber-300',
                  )}
                />
              </div>
              <span
                className={cn(
                  'shrink-0 text-[10.5px] font-semibold tabular-nums',
                  aprilFull ? 'text-emerald-300' : 'text-amber-300',
                )}
              >
                {aprilFull
                  ? isAr
                    ? '✓ مسدد'
                    : '✓ Paid'
                  : isAr
                    ? `متبقي ${formatAmount(aprilRemaining, locale)}`
                    : `${formatAmount(aprilRemaining, locale)} left`}
              </span>
            </div>
          </div>

          {/* Bucket 3: Advance Credit */}
          <motion.div
            animate={{ opacity: hasCredit ? 1 : 0.48 }}
            transition={{ duration: 0.25 }}
            className={cn(
              'rounded-xl border p-3 backdrop-blur-md transition-colors duration-300',
              hasCredit
                ? 'border-amber-400/50 bg-amber-950/30 shadow-[0_0_22px_-10px_rgba(251,191,36,0.35)]'
                : 'border-white/10 bg-white/[0.025]',
            )}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                {isAr ? '3. رصيد مقدّم لمايو' : '3. Advance Balance for May'}
              </span>
              <span
                className={cn(
                  'font-mono font-bold tabular-nums',
                  hasCredit ? 'text-amber-300' : 'text-slate-400',
                )}
              >
                {formatAmount(advanceCredit, locale)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={false}
                  animate={{ width: hasCredit ? '100%' : '0%' }}
                  transition={EIRADY_SPRING}
                  className="h-full rounded-full bg-linear-to-r from-amber-500 to-amber-300"
                />
              </div>
              <span
                className={cn(
                  'shrink-0 text-[10.5px] font-semibold',
                  hasCredit ? 'text-amber-300' : 'text-slate-400',
                )}
              >
                {hasCredit
                  ? isAr
                    ? 'محفوظ تلقائياً'
                    : 'Saved safely'
                  : isAr
                    ? 'لا يوجد فائض'
                    : 'No surplus'}
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </EngineCanvasShell>
  );
}

function HighCraftDepositVaultVisual({ locale }: { locale: SupportedLocale }) {
  const isAr = locale === 'ar';

  return (
    <EngineCanvasShell>
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Left: Operating Profit Ledger */}
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-emerald-950/55 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <TrendingUp className="h-4 w-4" />
              <span>{isAr ? 'حساب الإيجار والأرباح' : 'Your Monthly Profit'}</span>
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
              {isAr ? 'دخلك الفعلي' : 'Your Income'}
            </span>
          </div>

          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'إيجار محصّل' : 'Rent Collected'}</span>
              <span className="font-mono font-semibold text-white">
                {formatAmount(20000, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'مصاريف صيانة' : 'Repair Expenses'}</span>
              <span className="font-mono font-semibold text-rose-300">
                − {formatAmount(1450, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm font-bold text-emerald-300">
              <span>{isAr ? 'صافي الربح' : 'Real Net Profit'}</span>
              <span className="font-mono">{formatAmount(18550, locale)}</span>
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-200/80">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {isAr ? 'ما بيتأثرش بمبلغ التأمين أبداً' : 'Never mixed with deposits'}
            </span>
          </p>
        </div>

        {/* Right: Isolated Deposit Liability Vault */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-400/45 bg-amber-950/30 p-4 shadow-[0_0_28px_-12px_rgba(251,191,36,0.3)] backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Lock className="h-4 w-4" />
              <span>{isAr ? 'مبلغ التأمين (لوحده)' : 'Security Deposit'}</span>
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
              {isAr ? 'أمانة منفصلة' : 'Not Profit'}
            </span>
          </div>

          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-amber-100/85">
              <span>{isAr ? 'التأمين اللي استلمته' : 'Deposit Received'}</span>
              <span className="font-mono font-semibold text-white">
                {formatAmount(24000, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between text-amber-100/85">
              <span>{isAr ? 'خصم صيانة موثّق' : 'Repair Deduction'}</span>
              <span className="font-mono font-semibold text-amber-300">
                − {formatAmount(1500, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-dashed border-amber-400/35 pt-2.5 text-sm font-bold text-amber-300">
              <span>{isAr ? 'الباقي اللي هيرجع للمستأجر' : 'Amount to Return'}</span>
              <span className="font-mono">{formatAmount(22500, locale)}</span>
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200/85">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {isAr ? 'منفصل تماماً عن الإيجار والأرباح' : 'Kept completely separate'}
            </span>
          </p>
        </div>
      </div>
    </EngineCanvasShell>
  );
}

function HighCraftAuditReversalVisual({ locale }: { locale: SupportedLocale }) {
  const isAr = locale === 'ar';

  const entries = isAr
    ? [
        {
          id: '#PAY-412',
          title: 'الدفعة الأصلية (محفوظة في السجل)',
          amount: '+15,000 ج.م',
          badge: 'محفوظة',
          tone: 'neutral' as const,
        },
        {
          id: '#REV-412',
          title: 'إلغاء الدفعة — السبب: اتسجلت مرتين بالغلط',
          amount: '−15,000 ج.م',
          badge: 'تم الإلغاء',
          tone: 'amber' as const,
        },
        {
          id: 'SYNC',
          title: 'رجوع الشهور غير مدفوعة وتحديث الحسابات تلقائياً',
          amount: 'الحساب مظبوط 100%',
          badge: 'تم التحديث',
          tone: 'emerald' as const,
        },
      ]
    : [
        {
          id: '#PAY-412',
          title: 'Original Payment (Kept in History)',
          amount: '+15,000 EGP',
          badge: 'Saved',
          tone: 'neutral' as const,
        },
        {
          id: '#REV-412',
          title: 'Canceled Payment — Reason: Entered twice by mistake',
          amount: '−15,000 EGP',
          badge: 'Canceled',
          tone: 'amber' as const,
        },
        {
          id: 'SYNC',
          title: 'Linked rent months re-opened & balances updated automatically',
          amount: 'Balances Updated',
          tone: 'emerald' as const,
          badge: 'Synced',
        },
      ];

  return (
    <EngineCanvasShell>
      <div className="space-y-2.5">
        {entries.map((entry, idx) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08, duration: 0.3, ease: EIRADY_EASE }}
            className={cn(
              'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 backdrop-blur-md',
              entry.tone === 'neutral' && 'border-white/12 bg-white/[0.04]',
              entry.tone === 'amber' && 'border-amber-400/40 bg-amber-950/25',
              entry.tone === 'emerald' &&
                'border-emerald-400/45 bg-emerald-950/55 shadow-[0_0_24px_-10px_rgba(52,211,153,0.35)]',
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold',
                  entry.tone === 'neutral' && 'bg-white/10 text-slate-200',
                  entry.tone === 'amber' && 'bg-amber-500/20 text-amber-300',
                  entry.tone === 'emerald' &&
                    'bg-emerald-500/20 text-emerald-300',
                )}
              >
                {entry.tone === 'amber' ? (
                  <RotateCcw className="h-4 w-4" />
                ) : entry.tone === 'emerald' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <History className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] font-bold text-emerald-300/90">
                    {entry.id}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      entry.tone === 'neutral' && 'bg-white/10 text-slate-200',
                      entry.tone === 'amber' &&
                        'bg-amber-500/20 text-amber-200',
                      entry.tone === 'emerald' &&
                        'bg-emerald-500/20 text-emerald-200',
                    )}
                  >
                    {entry.badge}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-white">
                  {entry.title}
                </p>
              </div>
            </div>

            <span
              className={cn(
                'font-mono text-xs font-bold tabular-nums',
                entry.tone === 'neutral' && 'text-slate-300 line-through',
                entry.tone === 'amber' && 'text-amber-300',
                entry.tone === 'emerald' && 'text-emerald-300',
              )}
            >
              {entry.amount}
            </span>
          </motion.div>
        ))}
      </div>
    </EngineCanvasShell>
  );
}

export function FinancialEngineDiagrams() {
  const locale = useLocale() as SupportedLocale;
  const copy = COPY[locale];

  const [activeTab, setActiveTab] = React.useState<EngineTabKey>('split');
  const [incomingAmount, setIncomingAmount] = React.useState<number>(22000);

  const marchApplied = Math.min(incomingAmount, OVERDUE_MARCH);
  const afterMarch = incomingAmount - marchApplied;
  const aprilApplied = Math.min(afterMarch, CURRENT_APRIL);
  const aprilRemaining = CURRENT_APRIL - aprilApplied;
  const advanceCredit = Math.max(0, afterMarch - aprilApplied);

  const currentTab = copy.tabs[activeTab];

  const tabMeta: readonly {
    key: EngineTabKey;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'split', icon: GitBranch },
    { key: 'deposits', icon: Lock },
    { key: 'corrections', icon: History },
  ];

  return (
    <section
      id="financial-engine"
      className="scroll-mt-20 border-b border-border/80 bg-background py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <MotionReveal className="space-y-6">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.subtitle}
            </p>
          </div>

          {/* Clean Segmented Pillar Switcher — Full Untrimmed Labels */}
          <div
            role="tablist"
            aria-label={copy.title}
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/45 p-1.5 sm:inline-flex"
          >
            {tabMeta.map(({ key, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    'relative flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:flex-none sm:text-sm',
                    active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="engine-tab-pill"
                      transition={EIRADY_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-card shadow-xs ring-1 ring-border/80 dark:bg-background"
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      'relative z-10 h-4 w-4 shrink-0 transition-colors',
                      active ? 'text-brand' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 whitespace-nowrap">
                    {copy.tabs[key].label}
                  </span>
                </button>
              );
            })}
          </div>
        </MotionReveal>

        {/* Clean 2-Column Visual Spotlight */}
        <MotionReveal delay={0.1}>
          <div className="mt-8 grid items-center gap-8 rounded-2xl border border-border/85 bg-card p-6 shadow-xs sm:p-8 lg:grid-cols-12 lg:gap-10">
            {/* Explanation + Controls */}
            <div className="space-y-5 lg:col-span-5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EIRADY_EASE }}
                  className="space-y-5"
                >
                  <div className="space-y-2.5">
                    <h3 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                      {currentTab.heading}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {currentTab.summary}
                    </p>
                  </div>

                  {activeTab === 'split' ? (
                    <div className="space-y-2.5 rounded-xl border border-border/80 bg-muted/35 p-4">
                      <p className="text-xs font-semibold text-foreground">
                        {copy.tryAmountLabel}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {PRESET_AMOUNTS.map((amount) => {
                          const selected = incomingAmount === amount;
                          return (
                            <motion.button
                              key={amount}
                              type="button"
                              aria-pressed={selected}
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setIncomingAmount(amount)}
                              className={cn(
                                'rounded-lg border px-2 py-2 font-mono text-xs font-bold tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                                selected
                                  ? 'border-brand bg-brand text-brand-foreground shadow-xs'
                                  : 'border-border bg-card text-foreground hover:border-brand/45',
                              )}
                            >
                              {formatAmount(amount, locale)}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <ul className="space-y-2.5 pt-1">
                    {currentTab.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-foreground"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* High-Craft Interactive Visual Diagram */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.985 }}
                  transition={{ duration: 0.26, ease: EIRADY_EASE }}
                >
                  {activeTab === 'split' ? (
                    <HighCraftFifoVisual
                      incomingAmount={incomingAmount}
                      marchApplied={marchApplied}
                      aprilApplied={aprilApplied}
                      aprilRemaining={aprilRemaining}
                      advanceCredit={advanceCredit}
                      locale={locale}
                    />
                  ) : activeTab === 'deposits' ? (
                    <HighCraftDepositVaultVisual locale={locale} />
                  ) : (
                    <HighCraftAuditReversalVisual locale={locale} />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
