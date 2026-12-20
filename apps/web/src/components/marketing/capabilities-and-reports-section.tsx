'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  BellRing,
  Building2,
  FileSpreadsheet,
  FileText,
  Layers,
  MessageCircle,
  TrendingUp,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

interface ReportPreviewData {
  id: string;
  label: string;
  headline: string;
  rows: readonly { col1: string; col2: string; badge: string }[];
}

const REPORT_PREVIEWS: Record<SupportedLocale, readonly ReportPreviewData[]> = {
  ar: [
    {
      id: 'collection',
      label: 'تحصيل الإيجار',
      headline: 'إجمالي التحصيل لشهر أبريل: 112,500 ج.م (نسبة التحصيل 93%)',
      rows: [
        { col1: 'عمارة المعادي — 8 وحدات', col2: '76,500 ج.م', badge: '96%' },
        { col1: 'مكاتب مدينة نصر — 4 وحدات', col2: '36,000 ج.م', badge: '88%' },
      ],
    },
    {
      id: 'overdue',
      label: 'الإيجار المتأخر',
      headline: 'إجمالي المتأخرات المفتوحة: 8,500 ج.م عبر وحدتين',
      rows: [
        { col1: 'شقة 302 — متبقي مارس', col2: '4,000 ج.م', badge: 'متأخر 18 يوم' },
        { col1: 'مكتب 104 — قسط مارس', col2: '4,500 ج.م', badge: 'متأخر 9 أيام' },
      ],
    },
    {
      id: 'profitability',
      label: 'ربحية كل عقار',
      headline: 'صافي الربح بعد المصروفات: 98,350 ج.م',
      rows: [
        { col1: 'عمارة المعادي (صافي)', col2: '67,850 ج.م', badge: 'هامش 89%' },
        { col1: 'مكاتب مدينة نصر (صافي)', col2: '30,500 ج.م', badge: 'هامش 85%' },
      ],
    },
    {
      id: 'cashflow',
      label: 'التدفق النقدي الشهري',
      headline: 'متوسط التدفق الصافي الشهري: 94,200 ج.م',
      rows: [
        { col1: 'أبريل 2026 (وارد / منصرف)', col2: '+112,500 / -14,150', badge: 'صافي +98,350' },
        { col1: 'مارس 2026 (وارد / منصرف)', col2: '+104,000 / -11,800', badge: 'صافي +92,200' },
      ],
    },
  ],
  en: [
    {
      id: 'collection',
      label: 'Rent Collection',
      headline: 'April collections: 112,500 EGP (93% collection rate)',
      rows: [
        { col1: 'Maadi Building — 8 units', col2: '76,500 EGP', badge: '96%' },
        { col1: 'Nasr City Offices — 4 units', col2: '36,000 EGP', badge: '88%' },
      ],
    },
    {
      id: 'overdue',
      label: 'Overdue Rent',
      headline: 'Open arrears: 8,500 EGP across 2 units',
      rows: [
        { col1: 'Unit 302 — March balance', col2: '4,000 EGP', badge: '18d overdue' },
        { col1: 'Office 104 — March rent', col2: '4,500 EGP', badge: '9d overdue' },
      ],
    },
    {
      id: 'profitability',
      label: 'Property Profitability',
      headline: 'Net profit after expenses: 98,350 EGP',
      rows: [
        { col1: 'Maadi Building (Net)', col2: '67,850 EGP', badge: '89% margin' },
        { col1: 'Nasr City Offices (Net)', col2: '30,500 EGP', badge: '85% margin' },
      ],
    },
    {
      id: 'cashflow',
      label: 'Monthly Cash Flow',
      headline: 'Monthly net average: 94,200 EGP',
      rows: [
        { col1: 'Apr 2026 (In / Out)', col2: '+112,500 / -14,150', badge: 'Net +98,350' },
        { col1: 'Mar 2026 (In / Out)', col2: '+104,000 / -11,800', badge: 'Net +92,200' },
      ],
    },
  ],
};

export function CapabilitiesAndReportsSection() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = MARKETING_CONTENT[locale].features;
  const previews = REPORT_PREVIEWS[locale];
  const [activeReportId, setActiveReportId] = React.useState(previews[0]!.id);
  const currentReport =
    previews.find((r) => r.id === activeReportId) ?? previews[0]!;

  const bentoCopy = isArabic
    ? {
        receiptTitle: 'إيصالات PDF ومشاركة واتساب فورية',
        receiptDesc:
          'لكل دفعة سند تحصيل رسمي جاهز للطباعة أو الإرسال بضغطة واحدة لرقم المستأجر على واتساب.',
        receiptChip: 'سند #PAY-2026-0412 • جاهز للإرسال',
        vaultTitle: 'أرشيف مرفقات مشفّر لكل عقد ومصروف',
        vaultDesc:
          'احتفظ بصور العقود الموقعة، إيصالات إنستاباي، وفواتير الصيانة (PDF وصور) مع معاينة فورية وروابط مؤقتة.',
        vaultChips: ['عقد-شقة-302.pdf', 'تحويل-إنستاباي.jpg'],
        alertsTitle: 'تنبيهات صباحية للمتأخرات والاستحقاقات',
        alertsDesc:
          'إشعارات ذكية للأقساط المستحقة قريباً والمتأخرة وتجديدات الاشتراك دون مراجعة يدوية.',
        amendTitle: 'تعديل الزيادة السنوية بأمان',
        amendDesc:
          'طبّق الزيادة الجديدة على الشهور المستقبلية غير المسددة فقط مع بقاء التاريخ المحاسبي سليماً.',
        bulkTitle: 'إضافة وتكرار الوحدات وتحديد الأدوار',
        bulkDesc:
          'أنشئ شقق عمارة كاملة في ثوانٍ مع اختيار الدور لكل وحدة وتحديد نوعها ومساحتها.',
      }
    : {
        receiptTitle: 'Printable PDF & WhatsApp Receipts',
        receiptDesc:
          'Every recorded payment generates an A4 print-ready receipt and a one-click formatted WhatsApp summary.',
        receiptChip: 'Receipt #PAY-2026-0412 • Ready to share',
        vaultTitle: 'Encrypted Attachment Vault',
        vaultDesc:
          'Store signed lease PDFs, InstaPay transfer screenshots, and repair invoices with instant in-app preview.',
        vaultChips: ['lease-unit-302.pdf', 'instapay-proof.jpg'],
        alertsTitle: 'Morning Overdue & Due-Soon Alerts',
        alertsDesc:
          'Actionable alerts surface due-soon rent, overdue balances, and billing renewals automatically.',
        amendTitle: 'Forward-Only Rent Amendments',
        amendDesc:
          'Apply annual rent increases starting from any future period without rewriting settled history.',
        bulkTitle: 'Bulk Unit Duplication & Floors',
        bulkDesc:
          'Spin up an entire residential building in seconds with per-unit floor assignments and types.',
      };

  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-border/80 bg-background py-14 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="mt-9 grid gap-5 lg:grid-cols-12">
          {/* Featured Wide Interactive Reports Tile */}
          <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0F2D27] p-6 text-white sm:p-7 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                    <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-white">
                    {copy.reportsHeading}
                  </h3>
                </div>
                <span className="text-xs text-emerald-200/75">
                  {copy.exportNote}
                </span>
              </div>

              {/* Interactive Report Switcher */}
              <div
                role="tablist"
                aria-label={copy.reportsHeading}
                className="flex flex-wrap gap-1.5"
              >
                {previews.map((rep) => {
                  const active = rep.id === currentReport.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveReportId(rep.id)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400',
                        active
                          ? 'bg-emerald-400 text-[#062019]'
                          : 'bg-white/10 text-emerald-100 hover:bg-white/16',
                      )}
                    >
                      {rep.label}
                    </button>
                  );
                })}
              </div>

              {/* Live Miniature Report Table */}
              <div className="rounded-xl border border-white/10 bg-[#091815]/85 p-4">
                <p className="text-xs font-semibold text-emerald-300 sm:text-sm">
                  {currentReport.headline}
                </p>
                <div className="mt-3 divide-y divide-white/10">
                  {currentReport.rows.map((row) => (
                    <div
                      key={row.col1}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
                    >
                      <span className="text-emerald-50">{row.col1}</span>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-white tabular-nums">
                          {row.col2}
                        </span>
                        <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {row.badge}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Full 6-Report Tags */}
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/10 pt-4">
              {copy.reportsList.map((report) => (
                <span
                  key={report}
                  className="rounded-md border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-emerald-100/85"
                >
                  {report}
                </span>
              ))}
            </div>
          </article>

          {/* Right Stacked Visual Tiles */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <article className="flex flex-1 flex-col justify-between rounded-2xl border border-border/85 bg-card p-6">
              <div className="space-y-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-base font-bold text-foreground">
                  {bentoCopy.receiptTitle}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {bentoCopy.receiptDesc}
                </p>
              </div>
              <div className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-1.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <span>{bentoCopy.receiptChip}</span>
              </div>
            </article>

            <article className="flex flex-1 flex-col justify-between rounded-2xl border border-border/85 bg-card p-6">
              <div className="space-y-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-base font-bold text-foreground">
                  {bentoCopy.vaultTitle}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {bentoCopy.vaultDesc}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {bentoCopy.vaultChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 font-mono text-[11px] font-medium text-foreground"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </article>
          </div>

          {/* Bottom 3 Focused Feature Columns */}
          <article className="rounded-2xl border border-border/85 bg-card p-6 lg:col-span-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-subtle text-brand">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-foreground">
              {bentoCopy.alertsTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {bentoCopy.alertsDesc}
            </p>
          </article>

          <article className="rounded-2xl border border-border/85 bg-card p-6 lg:col-span-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-subtle text-brand">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-foreground">
              {bentoCopy.amendTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {bentoCopy.amendDesc}
            </p>
          </article>

          <article className="rounded-2xl border border-border/85 bg-card p-6 lg:col-span-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-subtle text-brand">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-foreground">
              {bentoCopy.bulkTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {bentoCopy.bulkDesc}
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-brand">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isArabic
                  ? 'توليد سريع مع اختيار الدور'
                  : 'Fast bulk duplication with floor picker'}
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
