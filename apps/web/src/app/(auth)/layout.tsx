import type { SupportedLocale } from '@pms/shared';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';

const MINI_CASHFLOW_BARS = [
  { expected: 74, collected: 62 },
  { expected: 78, collected: 74 },
  { expected: 82, collected: 70 },
  { expected: 85, collected: 82 },
  { expected: 90, collected: 86 },
  { expected: 96, collected: 92 },
] as const;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tApp = useTranslations('app');
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      {/* Architectural Financial Showcase Panel */}
      <aside className="relative hidden overflow-hidden bg-[#0A1E1A] text-sidebar-foreground lg:col-span-6 lg:flex xl:col-span-6">
        {/* Atmospheric Radial Lighting */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 75% 55% at 15% 12%, rgba(16, 185, 129, 0.17), transparent 65%), radial-gradient(ellipse 65% 50% at 88% 88%, rgba(20, 163, 127, 0.13), transparent 65%)',
          }}
        />

        {/* Masked Architectural Grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(52, 211, 153, 0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(52, 211, 153, 0.13) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage:
              'radial-gradient(ellipse 85% 75% at 50% 45%, black 35%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 75% at 50% 45%, black 35%, transparent 100%)',
          }}
        />

        {/* Balanced Centered Inner Showcase Container */}
        <div className="relative z-10 mx-auto flex h-full w-full max-w-xl flex-col justify-between px-10 py-9 xl:px-12">
          {/* Top Brand Strip */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogoMark size="lg" className="h-10 w-10" />
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-white">
                  {tApp('brand')}
                </p>
                <p className="text-xs text-emerald-100/60">
                  {tApp('tagline')}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>{isArabic ? 'ج.م • القاهرة' : 'EGP • Cairo'}</span>
            </span>
          </div>

          {/* Center Editorial + Live Financial Ledger Visual */}
          <div className="my-auto space-y-7 py-8">
            <div className="space-y-3.5">
              <h2
                className={
                  isArabic
                    ? 'font-display text-2xl font-bold leading-[1.45] tracking-tight text-white xl:text-[2rem]'
                    : 'font-display text-3xl font-bold leading-[1.2] tracking-tight text-white xl:text-[2.25rem]'
                }
              >
                {isArabic
                  ? 'اعرف بدقة كم يجب تحصيله، وكم تم تحصيله، وما صافي عائد عقاراتك.'
                  : 'Know exactly what rent is due, what has been collected, and what your properties actually generate.'}
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/65">
                {isArabic
                  ? 'دفتر مالي متكامل لملاك العقارات في مصر — يضبط جداول الاستحقاق، المتأخرات الجزئية، ملاحق تعديل الإيجار، وحسابات التأمين بدقة محاسبية.'
                  : 'A disciplined financial ledger built for landlords in Egypt — uniting rent schedules, partial arrears, rent amendments, and isolated security deposit accounting.'}
              </p>
            </div>

            {/* Layered Architectural Portfolio Snapshot Card */}
            <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-b from-[#112F29]/95 to-[#0C211D]/95 shadow-2xl shadow-black/45 backdrop-blur-md">
              {/* Card Header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {isArabic
                        ? 'عمارة النيل السكنية — المعادي'
                        : 'Al-Nil Residential Building — Maadi'}
                    </p>
                    <p className="text-[11px] text-emerald-100/55 tabular-nums">
                      {isArabic ? '4 وحدات مشغولة من 5' : '4 of 5 units occupied'}
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 tabular-nums">
                  <span>{isArabic ? 'إشغال 80%' : '80% occupied'}</span>
                </span>
              </div>

              {/* Hero Cash Flow + Mini Monthly Bars */}
              <div className="grid items-end gap-4 px-5 py-4 sm:grid-cols-12">
                <div className="space-y-1 sm:col-span-7">
                  <p className="text-[11px] font-medium text-emerald-100/60">
                    {isArabic
                      ? 'صافي التدفق النقدي الشهري'
                      : 'Monthly Net Cash Flow'}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-display text-2xl font-bold text-white tabular-nums xl:text-[1.7rem]">
                      {isArabic ? '55,000 ج.م' : 'EGP 55,000'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300 tabular-nums">
                      <TrendingUp className="h-3 w-3" />
                      <span>92%</span>
                    </span>
                  </div>
                </div>

                {/* 6-Month Visual Collection Bars */}
                <div
                  aria-hidden
                  dir="ltr"
                  className="flex h-14 items-end justify-end gap-1.5 sm:col-span-5"
                >
                  {MINI_CASHFLOW_BARS.map((bar, idx) => (
                    <div
                      key={idx}
                      className="flex h-full w-4 items-end gap-0.5"
                    >
                      <div
                        className="w-1.5 rounded-t-sm bg-white/15"
                        style={{ height: `${bar.expected}%` }}
                      />
                      <div
                        className={
                          idx === MINI_CASHFLOW_BARS.length - 1
                            ? 'w-2 rounded-t-sm bg-emerald-400'
                            : 'w-2 rounded-t-sm bg-emerald-500/65'
                        }
                        style={{ height: `${bar.collected}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Column Financial Strip */}
              <div className="grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 bg-black/20 rtl:divide-x-reverse">
                <div className="px-4 py-3">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'المحصل الشهري' : 'Collected'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-emerald-400 tabular-nums">
                    {isArabic ? '55,000 ج.م' : 'EGP 55,000'}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'متأخرات مستحقة' : 'Overdue'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-amber-300 tabular-nums">
                    {isArabic ? '19,000 ج.م' : 'EGP 19,000'}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'تأمين محتجز' : 'Held Deposits'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-white tabular-nums">
                    {isArabic ? '87,000 ج.م' : 'EGP 87,000'}
                  </p>
                </div>
              </div>

              {/* Recent Ledger Activity Preview */}
              <div className="divide-y divide-white/5 px-5 py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2 text-emerald-100/85">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>
                      {isArabic
                        ? 'وحدة A-101 — إنستاباي'
                        : 'Unit A-101 — InstaPay'}
                    </span>
                  </div>
                  <span className="font-semibold text-emerald-300 tabular-nums">
                    {isArabic ? '+15,000 ج.م' : '+EGP 15,000'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2 text-emerald-100/75">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>
                      {isArabic
                        ? 'وحدة B-204 — سداد جزئي'
                        : 'Unit B-204 — Partial payment'}
                    </span>
                  </div>
                  <span className="font-semibold text-amber-300 tabular-nums">
                    {isArabic ? 'متبقي 4,000 ج.م' : 'EGP 4,000 due'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Concise Financial Pillars */}
            <div className="grid grid-cols-3 gap-3 pt-1 text-[11px] text-emerald-100/70">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="leading-snug">
                  {isArabic ? 'دفتر مالي محصّن' : 'Audited Decimal Ledger'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="leading-snug">
                  {isArabic ? 'تخصيص FIFO ويدوي' : 'FIFO & Manual Allocation'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="leading-snug">
                  {isArabic ? 'تقارير وتصدير Excel' : 'Reports & Excel Exports'}
                </span>
              </div>
            </div>
          </div>

          {/* Grounded Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px] text-emerald-100/50">
            <span>
              {isArabic
                ? 'العملة الافتراضية: الجنيه المصري (EGP)'
                : 'Default currency: Egyptian Pound (EGP)'}
            </span>
            <span>{isArabic ? 'التوقيت: القاهرة' : 'Timezone: Africa/Cairo'}</span>
          </div>
        </div>
      </aside>

      {/* Clean Authentication Surface */}
      <div className="flex flex-col lg:col-span-6 xl:col-span-6">
        <header className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2.5 lg:invisible">
            <BrandLogoMark size="sm" />
            <span className="font-display text-base font-bold tracking-tight">
              {tApp('brand')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
