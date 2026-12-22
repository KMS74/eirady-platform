'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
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
    title: 'الفكرة المالية التي تميّز إيرادي عن أي جدول عادي',
    subtitle:
      'ثلاث قواعد محاسبية مدمجة داخل النظام تحميك من أخطاء الحسابات اليدوية وتبقي أرقامك مطابقة دائماً.',
    tryAmountLabel: 'جرّب تسجيل دفعة وشاهد التوزيع التلقائي:',
    tabs: {
      split: {
        label: 'توزيع الأقساط تلقائياً',
        heading: 'أي دفعة تُسدد المتأخر الأقدم أولاً بدون حسابات يدوية',
        summary:
          'سواء دفع المستأجر مبلغاً جزئياً أو أكثر من شهر مرة واحدة، يوزّع إيرادي المبلغ تلقائياً على الأقساط المفتوحة بالترتيب ويحفظ أي فائض كرصيد مقدّم.',
        points: [
          'إغلاق المتأخرات القديمة قبل القسط الحالي تلقائياً',
          'دعم كامل للدفعات الجزئية وتعدد طرق السداد',
          'حفظ أي فائض تلقائياً للشهر القادم بدون ضياع',
        ],
      },
      deposits: {
        label: 'خزنة التأمين المنفصلة',
        heading: 'التأمين معزول تماماً عن إيرادات الإيجار وصافي الربح',
        summary:
          'مبلغ التأمين أمانة للمستأجر وليس ربحاً — لذلك يحتفظ إيرادي بدفتر مستقل للتأمين يسجل التحصيل وخصومات الصيانة والمبلغ المسترد عند الإخلاء.',
        points: [
          'لا يضخّم أرباحك الشهرية أو تقارير التدفق النقدي',
          'توثيق واضح لأي خصم صيانة مع المرفقات',
          'رصيد مستحق الرد محسوب بدقة لحظة انتهاء العقد',
        ],
      },
      corrections: {
        label: 'عكس الأخطاء بأمان',
        heading: 'أخطأت في رقم دفعة؟ اعكسها بسجل مراجعة واضح بدون حذف',
        summary:
          'بدلاً من الحذف الصامت الذي يفسد كشف الحساب، يتيح لك إيرادي عكس أي دفعة خاطئة مع تسجيل السبب وإعادة فتح الأقساط المتأثرة تلقائياً.',
        points: [
          'سجل مراجعة كامل يحفظ القيد الأصلي والعكس والسبب',
          'إعادة احتساب حالة الأقساط المتأثرة في نفس اللحظة',
          'مثالي عند مشاركة الحسابات مع شركاء أو محاسب',
        ],
      },
    },
  },
  en: {
    title: 'The financial engine that separates Eirady from spreadsheets',
    subtitle:
      'Three built-in accounting safeguards prevent manual errors and keep every unit balance accurate.',
    tryAmountLabel: 'Try recording a payment to see automatic splitting:',
    tabs: {
      split: {
        label: 'Oldest-First Split',
        heading: 'Every payment clears oldest arrears first — automatically',
        summary:
          'Whether a tenant pays partially or covers multiple months at once, Eirady allocates the payment across open schedules in order and keeps any surplus as advance credit.',
        points: [
          'Closes overdue balances before applying to current rent',
          'Handles partial payments, transfers, and cash effortlessly',
          'Preserves overpayments safely for the upcoming month',
        ],
      },
      deposits: {
        label: 'Isolated Deposit Vault',
        heading: 'Security deposits never mix with your monthly rent revenue',
        summary:
          'A tenant deposit is a liability, not income — Eirady tracks collections, repair deductions, and move-out refunds in an isolated vault separate from profit reports.',
        points: [
          'Zero distortion in monthly income or net cash flow',
          'Itemized repair deductions backed by attached receipts',
          'Exact refundable balance ready on move-out day',
        ],
      },
      corrections: {
        label: 'Safe Reversal Trail',
        heading:
          'Entered the wrong amount? Reverse it cleanly without deleting history',
        summary:
          'Instead of silent deletes that break reconciliation, Eirady records a documented reversal entry and automatically restores the linked rent schedule balances.',
        points: [
          'Preserves original entry, reversal reason, and timestamp',
          'Instantly restores unpaid or partial installment states',
          'Built for clean transparency with co-owners and accountants',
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
            <span>{isAr ? 'توزيع FIFO تلقائي' : 'Auto Oldest-First'}</span>
          </span>
        </div>

        {/* 3 Allocation Target Buckets */}
        <div dir={textDir} className="space-y-2.5">
          {/* Bucket 1: March Arrears */}
          <div className="rounded-xl border border-emerald-400/40 bg-white/[0.045] p-3 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                {isAr ? '1. متبقي مارس (4,000)' : '1. March Arrears (4,000)'}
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
                {isAr ? '2. قسط أبريل (12,000)' : '2. April Rent (12,000)'}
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
                {isAr ? '3. رصيد مقدّم لمايو' : '3. Advance Credit for May'}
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
              <span>{isAr ? 'دفتر الإيراد والأرباح' : 'Operating Profit Ledger'}</span>
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
              {isAr ? 'دخل فعلي' : 'Revenue'}
            </span>
          </div>

          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'إيجار محصّل' : 'Collected Rent'}</span>
              <span className="font-mono font-semibold text-white">
                {formatAmount(20000, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'مصروفات صيانة' : 'Maintenance Expenses'}</span>
              <span className="font-mono font-semibold text-rose-300">
                − {formatAmount(1450, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm font-bold text-emerald-300">
              <span>{isAr ? 'صافي الربح' : 'True Net Profit'}</span>
              <span className="font-mono">{formatAmount(18550, locale)}</span>
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-200/80">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {isAr ? 'لا يتأثر أبداً بمبلغ التأمين' : 'Never inflated by deposits'}
            </span>
          </p>
        </div>

        {/* Right: Isolated Deposit Liability Vault */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-400/45 bg-amber-950/30 p-4 shadow-[0_0_28px_-12px_rgba(251,191,36,0.3)] backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Lock className="h-4 w-4" />
              <span>{isAr ? 'خزنة التأمين المنفصلة' : 'Isolated Deposit Vault'}</span>
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
              {isAr ? 'أمانة معزولة' : 'Liability'}
            </span>
          </div>

          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-amber-100/85">
              <span>{isAr ? 'تأمين مستلم' : 'Deposit Held'}</span>
              <span className="font-mono font-semibold text-white">
                {formatAmount(24000, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between text-amber-100/85">
              <span>{isAr ? 'خصم إصلاح موثّق' : 'Documented Repair'}</span>
              <span className="font-mono font-semibold text-amber-300">
                − {formatAmount(1500, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-dashed border-amber-400/35 pt-2.5 text-sm font-bold text-amber-300">
              <span>{isAr ? 'مستحق الرد للمستأجر' : 'Refundable Balance'}</span>
              <span className="font-mono">{formatAmount(22500, locale)}</span>
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200/85">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {isAr ? 'معزول محاسبياً بوضوح كامل' : 'Strict accounting firewall'}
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
          title: 'القيد الأصلي (محفوظ في السجل)',
          amount: '+15,000 ج.م',
          badge: 'محفوظ',
          tone: 'neutral' as const,
        },
        {
          id: '#REV-412',
          title: 'قيد عكسي موثّق — السبب: إدخال مكرر',
          amount: '−15,000 ج.م',
          badge: 'عكس آمن',
          tone: 'amber' as const,
        },
        {
          id: 'SYNC',
          title: 'إعادة فتح الأقساط المتأثرة وتحديث الرصيد تلقائياً',
          amount: 'رصيد مطابق 100%',
          badge: 'تم التحديث',
          tone: 'emerald' as const,
        },
      ]
    : [
        {
          id: '#PAY-412',
          title: 'Original Entry (Preserved in Ledger)',
          amount: '+15,000 EGP',
          badge: 'Intact',
          tone: 'neutral' as const,
        },
        {
          id: '#REV-412',
          title: 'Documented Reversal — Reason: Duplicate entry',
          amount: '−15,000 EGP',
          badge: 'Reversed',
          tone: 'amber' as const,
        },
        {
          id: 'SYNC',
          title: 'Linked rent schedules restored & reconciled instantly',
          amount: '100% Reconciled',
          badge: 'Restored',
          tone: 'emerald' as const,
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
