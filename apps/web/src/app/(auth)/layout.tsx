import type { SupportedLocale } from '@pms/shared';
import { Building2, TrendingUp } from 'lucide-react';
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
      <aside className="relative hidden overflow-hidden bg-[#0A1E1A] text-sidebar-foreground lg:col-span-6 lg:flex">
        {/* Subtle Radial Lighting */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 70% 50% at 20% 15%, rgba(16, 185, 129, 0.14), transparent 65%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(20, 163, 127, 0.10), transparent 65%)',
          }}
        />

        {/* Subtle Masked Grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(52, 211, 153, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(52, 211, 153, 0.12) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage:
              'radial-gradient(ellipse 80% 70% at 50% 45%, black 30%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 70% at 50% 45%, black 30%, transparent 100%)',
          }}
        />

        {/* Balanced Centered Inner Container */}
        <div className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col justify-between px-10 py-10">
          {/* Brand Header */}
          <div className="flex items-center gap-3">
            <BrandLogoMark size="lg" className="h-10 w-10" />
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-white">
                {tApp('brand')}
              </p>
              <p className="text-xs text-emerald-100/60">{tApp('tagline')}</p>
            </div>
          </div>

          {/* Center Headline + Clean Ledger Card */}
          <div className="my-auto space-y-8 py-10">
            <div className="space-y-3.5">
              <h2
                className={
                  isArabic
                    ? 'font-display text-2xl font-bold leading-[1.45] tracking-tight text-white xl:text-[2rem]'
                    : 'font-display text-3xl font-bold leading-[1.2] tracking-tight text-white xl:text-[2.2rem]'
                }
              >
                {isArabic
                  ? 'اعرف بدقة كم يجب تحصيله، وكم تم تحصيله، وما صافي عائد عقاراتك.'
                  : 'Know exactly what rent is due, what has been collected, and what your properties actually generate.'}
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/65">
                {isArabic
                  ? 'دفتر مالي متكامل لملاك العقارات في مصر لمتابعة الإيجارات، المتأخرات، المصروفات، وصافي التدفق النقدي.'
                  : 'A disciplined financial ledger for landlords in Egypt to track rent schedules, arrears, expenses, and net cash flow.'}
              </p>
            </div>

            {/* Clean Portfolio Snapshot Card */}
            <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-b from-[#112F29]/90 to-[#0C211D]/95 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Building2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <p className="truncate text-xs font-semibold text-white">
                    {isArabic
                      ? 'عمارة النيل السكنية — المعادي'
                      : 'Al-Nil Residential Building — Maadi'}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-emerald-300 tabular-nums">
                  {isArabic ? 'إشغال 80%' : '80% occupied'}
                </span>
              </div>

              <div className="flex items-end justify-between gap-4 px-5 py-5">
                <div className="space-y-1">
                  <p className="text-[11px] text-emerald-100/60">
                    {isArabic
                      ? 'صافي التدفق النقدي الشهري'
                      : 'Monthly Net Cash Flow'}
                  </p>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display text-2xl font-bold text-white tabular-nums">
                      {isArabic ? '55,000 ج.م' : 'EGP 55,000'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 tabular-nums">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>92%</span>
                    </span>
                  </div>
                </div>

                {/* Minimal 6-Month Bars */}
                <div
                  aria-hidden
                  dir="ltr"
                  className="flex h-12 items-end gap-1.5"
                >
                  {MINI_CASHFLOW_BARS.map((bar, idx) => (
                    <div
                      key={idx}
                      className={
                        idx === MINI_CASHFLOW_BARS.length - 1
                          ? 'w-2.5 rounded-t-sm bg-emerald-400'
                          : 'w-2.5 rounded-t-sm bg-emerald-500/45'
                      }
                      style={{ height: `${bar.collected}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-black/20 rtl:divide-x-reverse">
                <div className="px-4 py-3.5">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'المحصل الشهري' : 'Collected'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-emerald-400 tabular-nums">
                    {isArabic ? '55,000 ج.م' : 'EGP 55,000'}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'متأخرات مستحقة' : 'Overdue'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-amber-300 tabular-nums">
                    {isArabic ? '19,000 ج.م' : 'EGP 19,000'}
                  </p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-[11px] text-emerald-100/55">
                    {isArabic ? 'تأمين محتجز' : 'Held Deposits'}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-white tabular-nums">
                    {isArabic ? '87,000 ج.م' : 'EGP 87,000'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quiet Footer */}
          <p className="text-xs text-emerald-100/50">
            {isArabic
              ? 'العملة الافتراضية: الجنيه المصري (EGP) • التوقيت: القاهرة'
              : 'Default currency: Egyptian Pound (EGP) • Timezone: Africa/Cairo'}
          </p>
        </div>
      </aside>

      {/* Clean Authentication Surface */}
      <div className="flex flex-col lg:col-span-6">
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
