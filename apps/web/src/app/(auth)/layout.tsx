import type { SupportedLocale } from '@pms/shared';
import { useLocale, useTranslations } from 'next-intl';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';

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
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:col-span-5 lg:flex xl:col-span-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(52, 211, 153, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(52, 211, 153, 0.14) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/35">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-emerald-400"
              aria-hidden="true"
            >
              <path
                d="M4 20V8.5L12 3L20 8.5V20"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 20V13H15V20"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 9.5H15.5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-white">
              {tApp('brand')}
            </p>
            <p className="text-xs text-sidebar-foreground/60">
              {tApp('tagline')}
            </p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-8 py-12">
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-bold leading-snug tracking-tight text-white xl:text-4xl">
              {isArabic
                ? 'اعرف بدقة كم يجب تحصيله، وكم تم تحصيله، وما صافي عائد عقاراتك.'
                : 'Know exactly what rent is due, what has been collected, and what your properties actually generate.'}
            </h2>
            <p className="text-sm leading-relaxed text-sidebar-foreground/70">
              {isArabic
                ? 'دفتر مالي متكامل لملاك العقارات في مصر — يضبط جداول الاستحقاق، المتأخرات الجزئية، ملاحق تعديل الإيجار، وحسابات التأمين بدقة محاسبية.'
                : 'A disciplined financial ledger built for landlords in Egypt — uniting rent schedules, partial arrears, rent amendments, and isolated security deposit accounting.'}
            </p>
          </div>

          {/* Grounded Ledger Preview Card */}
          <div className="rounded-xl border border-sidebar-border bg-black/25 p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-sidebar-border pb-3 text-xs text-sidebar-foreground/65">
              <span>
                {isArabic
                  ? 'عمارة النيل السكنية — المعادي'
                  : 'Al-Nil Residential Building — Maadi'}
              </span>
              <span className="tabular-nums text-emerald-400">
                {isArabic ? 'نسبة الإشغال 80%' : '80% occupied'}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-sidebar-foreground/60">
                  {isArabic ? 'المحصل الشهري' : 'Collected'}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-emerald-400 tabular-nums">
                  {isArabic ? '٥٥,٠٠٠ ج.م' : 'EGP 55,000'}
                </p>
              </div>
              <div>
                <p className="text-xs text-sidebar-foreground/60">
                  {isArabic ? 'متأخرات مستحقة' : 'Overdue'}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-amber-300 tabular-nums">
                  {isArabic ? '١٩,٠٠٠ ج.م' : 'EGP 19,000'}
                </p>
              </div>
              <div>
                <p className="text-xs text-sidebar-foreground/60">
                  {isArabic ? 'رصيد التأمين' : 'Held deposits'}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                  {isArabic ? '٨٧,٠٠٠ ج.م' : 'EGP 87,000'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-sidebar-foreground/50">
          {isArabic
            ? 'العملة الافتراضية: الجنيه المصري (EGP) • التوقيت: القاهرة'
            : 'Default currency: Egyptian Pound (EGP) • Timezone: Africa/Cairo'}
        </p>
      </aside>

      {/* Clean Authentication Surface */}
      <div className="flex flex-col lg:col-span-7 xl:col-span-6">
        <header className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2.5 lg:invisible">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar font-display font-bold text-emerald-400">
              £
            </div>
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
