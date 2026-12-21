import type { SupportedLocale } from "@pms/shared";
import { BarChart3, Building2, CalendarClock, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import { BrandLogoMark } from "@/components/brand/brand-logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

const CAPABILITY_NODES = [
  {
    icon: Building2,
    titleAr: "العقارات والعقود",
    descAr: "إشغال تلقائي من العقود ومنع التداخل",
    titleEn: "Properties & Leases",
    descEn: "Lease-driven occupancy & rent amendments",
  },
  {
    icon: CalendarClock,
    titleAr: "جداول الاستحقاق",
    descAr: "توليد شهري تلقائي وتتبع المتأخرات",
    titleEn: "Auto Rent Schedules",
    descEn: "Monthly due dates & partial arrears tracking",
  },
  {
    icon: Wallet,
    titleAr: "التحصيل والإيصالات",
    descAr: "تخصيص تلقائي أو يدوي وإيصالات PDF",
    titleEn: "Collection & Receipts",
    descEn: "FIFO/manual allocation & printable receipts",
  },
  {
    icon: BarChart3,
    titleAr: "التدفق النقدي والتقارير",
    descAr: "المصروفات، 6 تقارير، وتصدير Excel",
    titleEn: "Cash Flow & Reports",
    descEn: "Expenses, 6 reports & Excel/CSV exports",
  },
] as const;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tApp = useTranslations("app");
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === "ar";

  return (
    <div className="grid min-h-dvh bg-transparent lg:grid-cols-12">
      {/* Architectural Workflow & Capabilities Showcase */}
      <aside className="glass-sidebar relative hidden overflow-y-auto border-e border-white/10 text-sidebar-foreground lg:col-span-6 lg:flex">
        {/* Subtle Ambient Depth */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 70% 50% at 20% 15%, rgba(16, 185, 129, 0.18), transparent 65%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(20, 163, 127, 0.14), transparent 65%)",
          }}
        />

        {/* Balanced Centered Inner Container */}
        <div className="relative z-10 mx-auto flex min-h-full w-full max-w-xl flex-col justify-between px-8 py-7 xl:px-12 xl:py-9">
          {/* Top Brand Header */}
          <Link
            href="/"
            className="flex w-fit items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <BrandLogoMark size="lg" className="h-10 w-10" />
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-white">
                {tApp("brand")}
              </p>
              <p className="text-xs text-emerald-100/60">{tApp("tagline")}</p>
            </div>
          </Link>

          {/* Center Headline + Generated Workflow Visual + 4-Node Diagram */}
          <div className="my-auto space-y-6 py-6">
            <div className="space-y-2.5">
              <h2
                className={
                  isArabic
                    ? "font-display text-2xl font-bold leading-[1.45] tracking-tight text-white xl:text-[1.85rem]"
                    : "font-display text-2xl font-bold leading-[1.22] tracking-tight text-white xl:text-[2rem]"
                }
              >
                {isArabic
                  ? "اعرف بدقة كم يجب تحصيله، وكم تم تحصيله، وما صافي عائد عقاراتك."
                  : "Know exactly what rent is due, what has been collected, and what your properties generate."}
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/65">
                {isArabic
                  ? "منظومة مالية متكاملة تربط وحداتك وعقودك بتحصيل الإيجار والمصروفات والتقارير."
                  : "One connected financial workflow linking your units, leases, collections, expenses, and reports."}
              </p>
            </div>

            {/* Generated Architectural Fintech Workflow Visual */}
            <div className="relative overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0A1E1A] shadow-2xl shadow-black/40">
              <Image
                src="/brand/auth-workflow-diagram.jpg"
                alt={
                  isArabic
                    ? "مخطط تدفق العمل المالي في منصة إيرادي من العقار والعقود إلى التحصيل والتقارير"
                    : "Eirady financial workflow diagram connecting buildings, leases, rent schedules, payments, and cash flow analytics"
                }
                width={1200}
                height={675}
                priority
                className="max-h-56 w-full object-cover xl:max-h-64"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/5"
              />
            </div>

            {/* 4-Stage Capability Legend Matching the Visual */}
            <div className="grid grid-cols-2 gap-3">
              {CAPABILITY_NODES.map((node) => {
                const Icon = node.icon;
                return (
                  <div
                    key={node.titleEn}
                    className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/[0.045] px-3.5 py-3 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-all hover:border-emerald-400/35 hover:bg-white/[0.08]"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/25">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-white">
                        {isArabic ? node.titleAr : node.titleEn}
                      </p>
                      <p className="text-[11px] leading-snug text-emerald-100/60">
                        {isArabic ? node.descAr : node.descEn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Clean Frosted Glass Authentication Surface */}
      <div className="relative flex min-w-0 flex-col overflow-hidden lg:col-span-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute top-1/4 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-400/14 blur-3xl dark:bg-emerald-500/15" />
        </div>
        <header className="flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring lg:invisible"
          >
            <BrandLogoMark size="sm" />
            <span className="truncate font-display text-base font-bold tracking-tight">
              {tApp("brand")}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
