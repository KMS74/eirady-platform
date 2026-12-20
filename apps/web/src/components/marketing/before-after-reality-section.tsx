'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { CheckCircle2, FileWarning, Layers, XCircle } from 'lucide-react';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';

interface ComparisonCopy {
  title: string;
  subtitle: string;
  beforeLabel: string;
  afterLabel: string;
  beforeHeading: string;
  afterHeading: string;
  beforeItems: readonly { label: string; detail: string }[];
  afterItems: readonly { label: string; detail: string }[];
}

const COPY: Record<SupportedLocale, ComparisonCopy> = {
  ar: {
    title: 'لماذا ينتقل الملاك من جداول Excel وواتساب إلى إيرادي؟',
    subtitle:
      'الفرق ليس في شكل الجداول فقط — بل في منظومة مالية مربوطة ببعضها تمنع الأخطاء قبل وقوعها.',
    beforeLabel: 'الطريقة التقليدية',
    afterLabel: 'مع إيرادي',
    beforeHeading: 'دفاتر، Excel، ولقطات واتساب مبعثرة',
    afterHeading: 'دفتر مالي حي ومربوط بكل وحدة وعقد',
    beforeItems: [
      {
        label: 'متابعة يدوية للمتأخرات كل شهر',
        detail: 'البحث في المحادثات القديمة لمعرفة من دفع نصف الإيجار ومن لم يدفع.',
      },
      {
        label: 'اختلاط مبلغ التأمين مع إيراد الإيجار',
        detail: 'يبدو رصيدك البنكي أكبر من أرباحك الحقيقية حتى لحظة رد التأمين.',
      },
      {
        label: 'معادلات تنكسر مع الزيادة السنوية',
        detail: 'تعديل خانة واحدة في ملف قديم قد يغيّر أرقام الأشهر السابقة بالخطأ.',
      },
      {
        label: 'ساعات لتجهيز كشف حساب للشركاء',
        detail: 'جمع الفواتير والسباكة والإيجارات يدوياً نهاية كل شهر.',
      },
    ],
    afterItems: [
      {
        label: 'أقساط وتنبيهات تُحدّث تلقائياً كل صباح',
        detail: 'حالة واضحة لكل وحدة (مدفوع، جزئي، متأخر) مع توزيع تلقائي للأقدم أولاً.',
      },
      {
        label: 'خزنة تأمين منفصلة تماماً عن الإيجار',
        detail: 'تتبّع التحصيل والخصم والاسترداد دون التأثير على صافي أرباحك.',
      },
      {
        label: 'تعديل آمن للزيادة السنوية وعكس موثّق',
        detail: 'الزيادة تُطبق على المستقبل فقط، وأي خطأ يُعكس بسجل مراجعة واضح.',
      },
      {
        label: 'إيصال واتساب و 6 تقارير Excel بضغطة زر',
        detail: 'شارك إيصال السداد مع المستأجر وكشف صافي الربح مع المحاسب في ثوانٍ.',
      },
    ],
  },
  en: {
    title: 'Why landlords move from Excel & WhatsApp threads to Eirady',
    subtitle:
      'The difference is not cosmetic — it is a connected financial ledger that prevents accounting mistakes before they compound.',
    beforeLabel: 'Manual tracking',
    afterLabel: 'With Eirady',
    beforeHeading: 'Fragile spreadsheets & scattered WhatsApp screenshots',
    afterHeading: 'One live ledger connected to every unit and lease',
    beforeItems: [
      {
        label: 'Manual arrears chasing every month',
        detail: 'Scrolling old chats to verify who paid half the rent and what remains.',
      },
      {
        label: 'Security deposits mixed into rent spend',
        detail: 'Monthly cash looks artificially high until a tenant moves out and asks for a refund.',
      },
      {
        label: 'Formulas breaking on annual rent increases',
        detail: 'Editing a single cell risks silently rewriting historical months.',
      },
      {
        label: 'Hours spent building statements for co-owners',
        detail: 'Reconciling maintenance bills, cash receipts, and transfers by hand.',
      },
    ],
    afterItems: [
      {
        label: 'Schedules & arrears updated every morning',
        detail: 'Clear status per unit (Paid, Partial, Overdue) with automatic oldest-first allocation.',
      },
      {
        label: 'Isolated security deposit vault',
        detail: 'Track collections, maintenance deductions, and refunds without distorting net income.',
      },
      {
        label: 'Safe rent amendments & reversible entries',
        detail: 'Rent changes apply forward only, and mistakes reverse cleanly with an audit trail.',
      },
      {
        label: 'WhatsApp receipts & 6 Excel reports in one click',
        detail: 'Send formatted tenant receipts and accountant-ready statements in seconds.',
      },
    ],
  },
};

export function BeforeAfterRealitySection() {
  const locale = useLocale() as SupportedLocale;
  const copy = COPY[locale];
  const [mobileView, setMobileView] = React.useState<'before' | 'after'>(
    'after',
  );

  return (
    <section className="border-b border-border/80 bg-card/35 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.subtitle}
            </p>
          </div>

          {/* Mobile view switcher */}
          <div
            role="tablist"
            aria-label={copy.title}
            className="inline-grid grid-cols-2 rounded-xl border border-border bg-muted/50 p-1 lg:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'before'}
              onClick={() => setMobileView('before')}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                mobileView === 'before'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground',
              )}
            >
              {copy.beforeLabel}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'after'}
              onClick={() => setMobileView('after')}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                mobileView === 'after'
                  ? 'bg-brand text-brand-foreground shadow-xs'
                  : 'text-muted-foreground',
              )}
            >
              {copy.afterLabel}
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Before Column */}
          <div
            className={cn(
              'rounded-2xl border border-border/90 bg-background/90 p-6 sm:p-7',
              mobileView === 'after' && 'hidden lg:block',
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/80 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400">
                  <FileWarning className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {copy.beforeLabel}
                  </p>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {copy.beforeHeading}
                  </h3>
                </div>
              </div>
            </div>

            <ul className="mt-5 space-y-4">
              {copy.beforeItems.map((item) => (
                <li key={item.label} className="flex items-start gap-3">
                  <XCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-500/80"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">
                      {item.label}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* After Column (Nile Spruce Architectural Accent) */}
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl border border-brand/35 bg-[#0F2D27] p-6 text-white shadow-[0_18px_44px_-18px_rgba(15,45,39,0.5)] sm:p-7',
              mobileView === 'before' && 'hidden lg:block',
            )}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-400/70 to-transparent"
            />
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    {copy.afterLabel}
                  </p>
                  <h3 className="font-display text-base font-bold text-white">
                    {copy.afterHeading}
                  </h3>
                </div>
              </div>
            </div>

            <ul className="mt-5 space-y-4">
              {copy.afterItems.map((item) => (
                <li key={item.label} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-white">
                      {item.label}
                    </p>
                    <p className="text-xs leading-relaxed text-emerald-100/75 sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
