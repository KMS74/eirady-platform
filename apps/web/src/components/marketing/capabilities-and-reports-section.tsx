'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import {
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  AlertsUnitsSpotSvg,
  ReceiptSpotSvg,
  ReportsSpotSvg,
  VaultSpotSvg,
} from './eirady-illustrations';

type FeatureId = 'reports' | 'receipts' | 'vault' | 'alerts';

interface CapabilityTile {
  id: FeatureId;
  title: string;
  description: string;
  benefitTag: string;
}

interface CapabilitiesCopy {
  title: string;
  subtitle: string;
  exploreHint: string;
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
      'اضغط على أي ميزة لمعاينة كيف تعمل داخل إيرادي وكيف توفر وقتك وتحمي أرباحك.',
    exploreHint: 'اختر ميزة للمعاينة التفاعلية',
    tiles: [
      {
        id: 'reports',
        title: '6 تقارير مالية وتصدير Excel جاهز',
        description:
          'تحصيل الإيجارات، المتأخرات، المصروفات، ربحية كل عقار، التدفق النقدي الشهري، وملخص التأمينات — قابلة للتصدير فوراً.',
        benefitTag: 'قرارات مبنية على أرقام حقيقية',
      },
      {
        id: 'receipts',
        title: 'إيصالات PDF ومشاركة واتساب فورية',
        description:
          'لكل دفعة سند تحصيل رسمي جاهز للطباعة أو المشاركة بضغطة واحدة لرقم المستأجر على واتساب.',
        benefitTag: 'توثيق فوري بدون خلافات',
      },
      {
        id: 'vault',
        title: 'أرشيف مرفقات مشفّر لكل عقد ومصروف',
        description:
          'احتفظ بصور العقود الموقّعة، إيصالات إنستاباي، وفواتير الصيانة (PDF وصور) مع معاينة سريعة وروابط آمنة.',
        benefitTag: 'كل مستنداتك في مكان واحد',
      },
      {
        id: 'alerts',
        title: 'تنبيهات ذكية وإعداد سريع للأدوار والوحدات',
        description:
          'أنشئ شقق عمارة كاملة في ثوانٍ مع تكرار الوحدات، وتلقَّ تنبيهات تلقائية للأقساط المستحقة والمتأخرة.',
        benefitTag: 'إعداد في دقائق ومتابعة آلية',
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
      'Select any capability below to preview how it works inside Eirady and how it helps your portfolio.',
    exploreHint: 'Select a feature for live preview',
    tiles: [
      {
        id: 'reports',
        title: '6 Financial Reports & One-Click Excel Export',
        description:
          'Rent collection, overdue balances, expenses, property profitability, monthly cash flow, and security deposit summaries.',
        benefitTag: 'Decisions backed by real numbers',
      },
      {
        id: 'receipts',
        title: 'Printable PDF & Instant WhatsApp Receipts',
        description:
          'Every payment generates a clean printable receipt and a one-tap formatted WhatsApp confirmation for your tenant.',
        benefitTag: 'Zero disputes with tenants',
      },
      {
        id: 'vault',
        title: 'Encrypted Document & Transfer Vault',
        description:
          'Store signed lease PDFs, InstaPay screenshots, and repair invoices with instant in-app preview and secure links.',
        benefitTag: 'Every document safely archived',
      },
      {
        id: 'alerts',
        title: 'Smart Alerts & Fast Multi-Floor Unit Setup',
        description:
          'Set up an entire building in seconds with unit duplication, backed by automatic due-soon and overdue alerts.',
        benefitTag: 'Setup in minutes, tracked daily',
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

const TILE_SVGS: Record<FeatureId, React.ReactNode> = {
  reports: <ReportsSpotSvg />,
  receipts: <ReceiptSpotSvg />,
  vault: <VaultSpotSvg />,
  alerts: <AlertsUnitsSpotSvg />,
};

const MONTHLY_BARS = [
  { labelAr: 'أكتوبر', labelEn: 'Oct', income: 68, expense: 18 },
  { labelAr: 'نوفمبر', labelEn: 'Nov', income: 76, expense: 14 },
  { labelAr: 'ديسمبر', labelEn: 'Dec', income: 82, expense: 22 },
  { labelAr: 'يناير', labelEn: 'Jan', income: 88, expense: 16 },
  { labelAr: 'فبراير', labelEn: 'Feb', income: 92, expense: 12 },
  { labelAr: 'مارس', labelEn: 'Mar', income: 96, expense: 15 },
] as const;

function InteractiveFeaturePreview({
  featureId,
  locale,
}: {
  featureId: FeatureId;
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';
  const [receiptSent, setReceiptSent] = React.useState(false);

  if (featureId === 'reports') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-emerald-300">
              {isAr ? 'تقرير التدفق النقدي الشهري' : 'Monthly Cash Flow Report'}
            </p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {isAr ? '+114,200 ج.م' : '+114,200 EGP'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{isAr ? 'تصدير Excel جاهز' : 'Excel Export Ready'}</span>
          </span>
        </div>

        {/* Animated 6-Month Bar Chart */}
        <div className="rounded-xl border border-white/10 bg-[#081A16] p-4">
          <div className="grid h-40 grid-cols-6 items-end gap-2.5 sm:gap-3">
            {MONTHLY_BARS.map((bar, idx) => (
              <div
                key={bar.labelEn}
                className="flex h-full flex-col items-center justify-end gap-2"
              >
                <div className="flex h-28 w-full items-end justify-center gap-1">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      delay: idx * 0.06,
                      duration: 0.45,
                      ease: EIRADY_EASE,
                    }}
                    style={{
                      height: `${bar.income}%`,
                      transformOrigin: 'bottom',
                    }}
                    className="w-3.5 rounded-t-md bg-linear-to-t from-emerald-600 to-emerald-400 sm:w-4"
                  />
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      delay: idx * 0.06 + 0.08,
                      duration: 0.4,
                      ease: EIRADY_EASE,
                    }}
                    style={{
                      height: `${bar.expense}%`,
                      transformOrigin: 'bottom',
                    }}
                    className="w-2.5 rounded-t-md bg-amber-400/80 sm:w-3"
                  />
                </div>
                <span className="text-[10px] font-medium text-emerald-100/70">
                  {isAr ? bar.labelAr : bar.labelEn}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-emerald-100/75">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400" />
                {isAr ? 'تحصيل الإيجار' : 'Collected Rent'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
                {isAr ? 'مصروفات الصيانة' : 'Expenses'}
              </span>
            </div>
            <span className="font-mono font-semibold text-emerald-300">
              {isAr ? 'التأمين معزول' : 'Deposits Isolated'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (featureId === 'receipts') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-white/12 bg-[#081A16] p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <p className="text-[11px] font-semibold text-emerald-300">
                {isAr ? 'سند تحصيل رسمي #RCP-1042' : 'Official Receipt #RCP-1042'}
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-white">
                {isAr ? 'عمارة النيل • شقة 4B' : 'Nile Residence • Unit 4B'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {isAr ? 'مدفوع بالكامل' : 'Paid in Full'}
            </span>
          </div>

          <div className="mt-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'قسط مارس (متأخر)' : 'March Arrears'}</span>
              <span className="font-mono font-semibold text-white">
                {isAr ? '4,000 ج.م' : '4,000 EGP'}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>{isAr ? 'قسط أبريل (الحالي)' : 'April Rent'}</span>
              <span className="font-mono font-semibold text-white">
                {isAr ? '12,000 ج.م' : '12,000 EGP'}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm font-bold text-emerald-300">
              <span>{isAr ? 'إجمالي الدفعة (إنستاباي)' : 'Total Paid (InstaPay)'}</span>
              <span className="font-mono">
                {isAr ? '16,000 ج.م' : '16,000 EGP'}
              </span>
            </div>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setReceiptSent(true)}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm',
            receiptSent
              ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
              : 'bg-emerald-400 text-[#062019] hover:bg-emerald-300',
          )}
        >
          {receiptSent ? (
            <>
              <Check className="h-4 w-4" />
              <span>
                {isAr
                  ? 'تم تجهيز رسالة واتساب وإيصال PDF بنجاح ✓'
                  : 'WhatsApp Confirmation & PDF Ready ✓'}
              </span>
            </>
          ) : (
            <>
              <MessageCircle className="h-4 w-4" />
              <span>
                {isAr
                  ? 'جرّب: إرسال الإيصال للمستأجر عبر واتساب'
                  : 'Try: Send Receipt to Tenant via WhatsApp'}
              </span>
            </>
          )}
        </motion.button>
      </div>
    );
  }

  if (featureId === 'vault') {
    const docs = isAr
      ? [
          { name: 'عقد_إيجار_شقة_4B.pdf', meta: 'PDF • 1.4 MB', tag: 'عقد موقّع' },
          { name: 'إيصال_إنستاباي_أبريل.jpg', meta: 'صورة • 420 KB', tag: 'إثبات سداد' },
          { name: 'فاتورة_صيانة_المصعد.pdf', meta: 'PDF • 680 KB', tag: 'مصروف عقار' },
        ]
      : [
          { name: 'Lease_Unit_4B_Signed.pdf', meta: 'PDF • 1.4 MB', tag: 'Signed Lease' },
          { name: 'InstaPay_April_Transfer.jpg', meta: 'Image • 420 KB', tag: 'Payment Proof' },
          { name: 'Elevator_Repair_Invoice.pdf', meta: 'PDF • 680 KB', tag: 'Expense' },
        ];

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {isAr ? 'خزنة المستندات المشفرة' : 'Encrypted Document Vault'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            <span>{isAr ? 'روابط آمنة' : 'Signed URLs'}</span>
          </span>
        </div>

        <div className="space-y-2.5">
          {docs.map((doc, idx) => (
            <motion.div
              key={doc.name}
              initial={{ opacity: 0, x: isAr ? 12 : -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.3, ease: EIRADY_EASE }}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#081A16] p-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-white">
                    {doc.name}
                  </p>
                  <p className="text-[11px] text-emerald-100/65">{doc.meta}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-md border border-emerald-400/25 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                {doc.tag}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // alerts
  const units = isAr
    ? [
        { num: '101', status: 'paid', label: 'مسدد' },
        { num: '102', status: 'paid', label: 'مسدد' },
        { num: '201', status: 'due', label: 'مستحق قريباً' },
        { num: '202', status: 'overdue', label: 'متأخر 4 أيام' },
        { num: '301', status: 'paid', label: 'مسدد' },
        { num: '302', status: 'vacant', label: 'شاغرة' },
      ]
    : [
        { num: '101', status: 'paid', label: 'Paid' },
        { num: '102', status: 'paid', label: 'Paid' },
        { num: '201', status: 'due', label: 'Due Soon' },
        { num: '202', status: 'overdue', label: '4d Overdue' },
        { num: '301', status: 'paid', label: 'Paid' },
        { num: '302', status: 'vacant', label: 'Vacant' },
      ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-emerald-200">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Building2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>{isAr ? 'مخطط وحدات العمارة' : 'Building Unit Matrix'}</span>
        </span>
        <span className="font-mono text-[11px] text-emerald-300">
          {isAr ? '3 أدوار • 6 وحدات' : '3 Floors • 6 Units'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {units.map((u, idx) => (
          <motion.div
            key={u.num}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05, duration: 0.25, ease: EIRADY_EASE }}
            className={cn(
              'rounded-xl border p-3',
              u.status === 'paid' &&
                'border-emerald-400/25 bg-emerald-500/12 text-emerald-200',
              u.status === 'due' &&
                'border-amber-400/35 bg-amber-500/15 text-amber-200',
              u.status === 'overdue' &&
                'border-rose-400/40 bg-rose-500/18 text-rose-200',
              u.status === 'vacant' &&
                'border-white/12 bg-white/[0.04] text-slate-300',
            )}
          >
            <p className="font-mono text-sm font-bold text-white">{u.num}</p>
            <p className="mt-0.5 text-[11px] font-semibold">{u.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-100">
        <BellRing className="h-4 w-4 shrink-0 text-amber-300" />
        <span>
          {isAr
            ? 'تنبيه تلقائي: قسط وحدة 202 متأخر 4 أيام — اضغط لتسجيل الدفعة'
            : 'Auto-alert: Unit 202 is 4 days overdue — tap to record payment'}
        </span>
      </div>
    </div>
  );
}

export function CapabilitiesAndReportsSection() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = COPY[locale];
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const [activeFeature, setActiveFeature] = React.useState<FeatureId>('reports');

  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-border/80 bg-card/35 py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <MotionReveal className="mx-auto max-w-2xl space-y-2.5 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </MotionReveal>

        {/* Interactive Feature Selector + Live Self-Explanatory Visual Preview */}
        <MotionReveal delay={0.08}>
          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
            {/* Start Column: 4 Interactive Feature Tiles */}
            <div
              role="tablist"
              aria-label={copy.exploreHint}
              className="grid gap-3 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1"
            >
              {copy.tiles.map((tile) => {
                const isActive = activeFeature === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFeature(tile.id)}
                    className={cn(
                      'group relative flex w-full items-start gap-4 rounded-2xl border p-4 text-start transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:p-5',
                      isActive
                        ? 'border-brand/50 bg-card shadow-sm ring-1 ring-brand/20'
                        : 'border-border/80 bg-card/65 hover:border-brand/30 hover:bg-card',
                    )}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="feature-active-bar"
                        transition={EIRADY_SPRING}
                        aria-hidden="true"
                        className="absolute inset-y-3 start-0 w-1 rounded-e-full bg-brand"
                      />
                    ) : null}

                    <div className="shrink-0 transition-transform duration-300 group-hover:scale-105">
                      {TILE_SVGS[tile.id]}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-sm font-bold text-foreground sm:text-base">
                        {tile.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                        {tile.description}
                      </p>
                      <p className="inline-flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-brand">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>{tile.benefitTag}</span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* End Column: Live Interactive Visual Preview */}
            <div className="glass-dark-showcase flex flex-col justify-center rounded-2xl p-5 text-white sm:p-7 lg:col-span-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeFeature}
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.985 }}
                  transition={{ duration: 0.28, ease: EIRADY_EASE }}
                >
                  <InteractiveFeaturePreview
                    featureId={activeFeature}
                    locale={locale}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </MotionReveal>

        {/* Quiet Compact Resource & Story Strip */}
        <MotionReveal delay={0.12}>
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
        </MotionReveal>
      </div>
    </section>
  );
}
