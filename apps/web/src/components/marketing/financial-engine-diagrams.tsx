'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { CheckCircle2, GitBranch, History, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from 'next-intl';
import {
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';
import {
  AuditReversalDiagramSvg,
  DepositVaultDiagramSvg,
  FifoPipeDiagramSvg,
} from './eirady-illustrations';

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
        heading: 'Entered the wrong amount? Reverse it cleanly without deleting history',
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

            {/* Large Custom SVG Diagram */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[18px] shadow-[0_18px_45px_-20px_rgba(15,45,39,0.5)]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.26, ease: EIRADY_EASE }}
                  >
                    {activeTab === 'split' ? (
                      <FifoPipeDiagramSvg
                        incomingAmount={incomingAmount}
                        marchApplied={marchApplied}
                        aprilApplied={aprilApplied}
                        aprilRemaining={aprilRemaining}
                        advanceCredit={advanceCredit}
                        locale={locale}
                      />
                    ) : activeTab === 'deposits' ? (
                      <DepositVaultDiagramSvg locale={locale} />
                    ) : (
                      <AuditReversalDiagramSvg locale={locale} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
