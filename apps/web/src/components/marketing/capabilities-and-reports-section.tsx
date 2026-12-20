'use client';

import type { SupportedLocale } from '@pms/shared';
import { ArrowLeft, ArrowRight, BookOpen, Download } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  AlertsUnitsSpotSvg,
  ReceiptSpotSvg,
  ReportsSpotSvg,
  VaultSpotSvg,
} from './eirady-illustrations';

interface CapabilityTile {
  id: 'reports' | 'receipts' | 'vault' | 'alerts';
  title: string;
  description: string;
}

interface CapabilitiesCopy {
  title: string;
  subtitle: string;
  tiles: readonly [
    CapabilityTile,
    CapabilityTile,
    CapabilityTile,
    CapabilityTile,
  ];
  guideLabel: string;
  guideDesc: string;
  openGuide: string;
  downloadPdf: string;
  pdfHref: string;
  aboutLink: string;
}

const COPY: Record<SupportedLocale, CapabilitiesCopy> = {
  ar: {
    title: 'كل الأدوات اليومية التي يحتاجها مالك العقار في مصر',
    subtitle:
      'واجهة بسيطة وسريعة بالعربية والإنجليزية تغطّي التقارير، الإيصالات، المرفقات، والتنبيهات بدون تعقيد.',
    tiles: [
      {
        id: 'reports',
        title: '6 تقارير مالية وتصدير Excel جاهز',
        description:
          'تحصيل الإيجارات، المتأخرات، المصروفات، ربحية كل عقار، التدفق النقدي الشهري، وملخص التأمينات — قابلة للتصدير فوراً.',
      },
      {
        id: 'receipts',
        title: 'إيصالات PDF ومشاركة واتساب فورية',
        description:
          'لكل دفعة سند تحصيل رسمي جاهز للطباعة أو المشاركة بضغطة واحدة لرقم المستأجر على واتساب.',
      },
      {
        id: 'vault',
        title: 'أرشيف مرفقات مشفّر لكل عقد ومصروف',
        description:
          'احتفظ بصور العقود الموقّعة، إيصالات إنستاباي، وفواتير الصيانة (PDF وصور) مع معاينة سريعة وروابط آمنة.',
      },
      {
        id: 'alerts',
        title: 'تنبيهات ذكية وإعداد سريع للأدوار والوحدات',
        description:
          'أنشئ شقق عمارة كاملة في ثوانٍ مع تكرار الوحدات، وتلقَّ تنبيهات تلقائية للأقساط المستحقة والمتأخرة.',
      },
    ],
    guideLabel: 'هل تريد رؤية كل ميزة خطوة بخطوة؟',
    guideDesc: 'تصفح دليل المستخدم المصور أونلاين أو حمّله بصيغة PDF.',
    openGuide: 'افتح دليل المستخدم',
    downloadPdf: 'تحميل PDF (عربي)',
    pdfHref: '/docs/eirady-user-guide-ar.pdf',
    aboutLink: 'تعرّف على قصة إيرادي',
  },
  en: {
    title: 'Every daily tool an Egyptian landlord actually needs',
    subtitle:
      'A calm bilingual Arabic & English workspace covering reports, receipts, document storage, and morning alerts.',
    tiles: [
      {
        id: 'reports',
        title: '6 Financial Reports & One-Click Excel Export',
        description:
          'Rent collection, overdue balances, expenses, property profitability, monthly cash flow, and security deposit summaries.',
      },
      {
        id: 'receipts',
        title: 'Printable PDF & Instant WhatsApp Receipts',
        description:
          'Every payment generates a clean printable receipt and a one-tap formatted WhatsApp confirmation for your tenant.',
      },
      {
        id: 'vault',
        title: 'Encrypted Document & Transfer Vault',
        description:
          'Store signed lease PDFs, InstaPay screenshots, and repair invoices with instant in-app preview and secure links.',
      },
      {
        id: 'alerts',
        title: 'Smart Alerts & Fast Multi-Floor Unit Setup',
        description:
          'Set up an entire building in seconds with unit duplication, backed by automatic due-soon and overdue alerts.',
      },
    ],
    guideLabel: 'Want a step-by-step walkthrough of every screen?',
    guideDesc: 'Read the illustrated user guide online or download the PDF.',
    openGuide: 'Open User Guide',
    downloadPdf: 'Download PDF (EN)',
    pdfHref: '/docs/eirady-user-guide-en.pdf',
    aboutLink: 'About Eirady',
  },
};

const TILE_SVGS: Record<CapabilityTile['id'], React.ReactNode> = {
  reports: <ReportsSpotSvg />,
  receipts: <ReceiptSpotSvg />,
  vault: <VaultSpotSvg />,
  alerts: <AlertsUnitsSpotSvg />,
};

export function CapabilitiesAndReportsSection() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = COPY[locale];
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-border/80 bg-card/35 py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl space-y-2.5 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        {/* Clean 2x2 Illustrated Capability Grid */}
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {copy.tiles.map((tile) => (
            <article
              key={tile.id}
              className="flex flex-col gap-4 rounded-2xl border border-border/85 bg-card p-6 shadow-xs transition-colors hover:border-brand/35 sm:flex-row sm:items-start"
            >
              <div className="shrink-0">{TILE_SVGS[tile.id]}</div>
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-foreground sm:text-lg">
                  {tile.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {tile.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Quiet Compact Resource & Story Strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/80 bg-background/85 p-5 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-0.5">
            <p className="font-display text-sm font-bold text-foreground sm:text-base">
              {copy.guideLabel}
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {copy.guideDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              render={<Link href="/guide" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>{copy.openGuide}</span>
            </Button>

            <Button
              render={<a href={copy.pdfHref} download />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>{copy.downloadPdf}</span>
            </Button>

            <Button
              render={<Link href="/about" />}
              nativeButton={false}
              variant="ghost"
              size="sm"
              className="gap-1.5 text-brand hover:text-brand"
            >
              <span>{copy.aboutLink}</span>
              <DirectionalArrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
