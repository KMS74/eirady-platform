'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileSignature,
  FileSpreadsheet,
  MessageCircle,
  Printer,
  Wallet,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import {
  MARKETING_CONTENT,
  type LifecycleStage,
} from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

const STAGE_ICONS: Record<
  LifecycleStage['id'],
  React.ComponentType<{ className?: string }>
> = {
  portfolio: Building2,
  lease: FileSignature,
  payments: Wallet,
  reports: BarChart3,
};

function StageVisualPreview({
  stageId,
  locale,
}: {
  stageId: LifecycleStage['id'];
  locale: SupportedLocale;
}) {
  const isArabic = locale === 'ar';

  if (stageId === 'portfolio') {
    const units = isArabic
      ? [
          { code: '101', floor: 'الدور 1', status: 'occupied', label: 'مشغولة' },
          { code: '102', floor: 'الدور 1', status: 'occupied', label: 'مشغولة' },
          { code: '201', floor: 'الدور 2', status: 'occupied', label: 'مشغولة' },
          { code: '202', floor: 'الدور 2', status: 'vacant', label: 'شاغرة' },
          { code: '301', floor: 'الدور 3', status: 'occupied', label: 'مشغولة' },
          { code: '302', floor: 'الدور 3', status: 'maintenance', label: 'صيانة' },
        ]
      : [
          { code: '101', floor: 'Floor 1', status: 'occupied', label: 'Occupied' },
          { code: '102', floor: 'Floor 1', status: 'occupied', label: 'Occupied' },
          { code: '201', floor: 'Floor 2', status: 'occupied', label: 'Occupied' },
          { code: '202', floor: 'Floor 2', status: 'vacant', label: 'Vacant' },
          { code: '301', floor: 'Floor 3', status: 'occupied', label: 'Occupied' },
          { code: '302', floor: 'Floor 3', status: 'maintenance', label: 'Maint.' },
        ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div>
            <p className="text-xs text-emerald-300">
              {isArabic ? 'خريطة الإشغال الحية' : 'Live Occupancy Matrix'}
            </p>
            <h4 className="font-display text-base font-bold text-white">
              {isArabic ? 'عمارة المعادي السكنية — 6 وحدات' : 'Maadi Residence — 6 Units'}
            </h4>
          </div>
          <span className="rounded-lg bg-emerald-400/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
            {isArabic ? 'إشغال 67%' : '67% Occupied'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {units.map((u) => (
            <div
              key={u.code}
              className={cn(
                'rounded-xl border p-3',
                u.status === 'occupied' &&
                  'border-emerald-400/30 bg-emerald-400/10',
                u.status === 'vacant' && 'border-white/15 bg-white/[0.04]',
                u.status === 'maintenance' &&
                  'border-amber-400/35 bg-amber-500/10',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-white tabular-nums">
                  #{u.code}
                </span>
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    u.status === 'occupied' && 'bg-emerald-400',
                    u.status === 'vacant' && 'bg-slate-400',
                    u.status === 'maintenance' && 'bg-amber-400',
                  )}
                />
              </div>
              <p className="mt-1 text-[11px] text-emerald-100/65">{u.floor}</p>
              <p
                className={cn(
                  'mt-2 text-[11px] font-semibold',
                  u.status === 'occupied' && 'text-emerald-300',
                  u.status === 'vacant' && 'text-slate-300',
                  u.status === 'maintenance' && 'text-amber-300',
                )}
              >
                {u.label}
              </p>
            </div>
          ))}
        </div>

        <p className="text-xs text-emerald-100/70">
          {isArabic
            ? 'أضف شققاً متعددة دفعة واحدة مع اختيار الدور لكل وحدة — وتتحدث حالة الإشغال تلقائياً عند تفعيل العقود.'
            : 'Bulk-duplicate units with per-unit floor selection — occupancy updates automatically when leases activate.'}
        </p>
      </div>
    );
  }

  if (stageId === 'lease') {
    const schedules = isArabic
      ? [
          { month: 'يناير 2026', amount: '12,000 ج.م', status: 'مدفوع', tone: 'emerald' },
          { month: 'فبراير 2026', amount: '12,000 ج.م', status: 'مدفوع', tone: 'emerald' },
          { month: 'مارس 2026', amount: '12,000 ج.م', status: 'جزئي (4,000 متبقي)', tone: 'amber' },
          { month: 'أبريل 2026', amount: '12,000 ج.م', status: 'مستحق اليوم', tone: 'crimson' },
        ]
      : [
          { month: 'Jan 2026', amount: '12,000 EGP', status: 'Paid', tone: 'emerald' },
          { month: 'Feb 2026', amount: '12,000 EGP', status: 'Paid', tone: 'emerald' },
          { month: 'Mar 2026', amount: '12,000 EGP', status: 'Partial (4k left)', tone: 'amber' },
          { month: 'Apr 2026', amount: '12,000 EGP', status: 'Due today', tone: 'crimson' },
        ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div>
            <p className="text-xs text-emerald-300">
              {isArabic ? 'توليد تلقائي للأقساط' : 'Automatic Schedule Engine'}
            </p>
            <h4 className="font-display text-base font-bold text-white">
              {isArabic ? 'عقد شقة 302 — أحمد المنصور' : 'Lease Unit 302 — Ahmed El-Mansour'}
            </h4>
          </div>
          <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
            {isArabic ? 'تأمين منفصل: 24,000 ج.م' : 'Vault Deposit: 24,000 EGP'}
          </span>
        </div>

        <div className="space-y-2">
          {schedules.map((s) => (
            <div
              key={s.month}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#091815]/80 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <CalendarClock
                  className="h-4 w-4 text-emerald-300/80"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-white sm:text-sm">
                  {s.month}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-emerald-100 tabular-nums">
                  {s.amount}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                    s.tone === 'emerald' && 'bg-emerald-500/15 text-emerald-300',
                    s.tone === 'amber' && 'bg-amber-500/15 text-amber-300',
                    s.tone === 'crimson' && 'bg-red-500/15 text-red-300',
                  )}
                >
                  {s.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-emerald-100/70">
          {isArabic
            ? 'لا حاجة لإنشاء فواتير كل شهر — تفعيل العقد يولّد جميع الاستحقاقات ويمنع تداخل العقود على نفس الوحدة.'
            : 'No manual monthly invoicing — activating a lease generates every due date and blocks overlapping contracts.'}
        </p>
      </div>
    );
  }

  if (stageId === 'payments') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div>
            <p className="text-xs text-emerald-300">
              {isArabic ? 'إيصال سداد فوري' : 'Instant Official Receipt'}
            </p>
            <h4 className="font-display text-base font-bold text-white">
              {isArabic ? 'سند تحصيل #PAY-2026-0412' : 'Payment Receipt #PAY-2026-0412'}
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isArabic ? 'مُثبت في الدفتر' : 'Posted to Ledger'}</span>
          </span>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#091815]/90 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
            <span className="text-xs text-emerald-100/70">
              {isArabic ? 'المبلغ المستلم عبر إنستاباي' : 'Received via InstaPay'}
            </span>
            <span className="font-mono text-2xl font-bold text-emerald-300 tabular-nums">
              {isArabic ? '16,000 ج.م' : '16,000 EGP'}
            </span>
          </div>

          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-white/[0.04] px-3 py-2">
              <p className="text-emerald-100/60">
                {isArabic ? 'متبقي مارس (مغلق)' : 'March balance (Closed)'}
              </p>
              <p className="mt-0.5 font-mono font-bold text-white tabular-nums">
                {isArabic ? '4,000 ج.م' : '4,000 EGP'}
              </p>
            </div>
            <div className="rounded-lg bg-white/[0.04] px-3 py-2">
              <p className="text-emerald-100/60">
                {isArabic ? 'قسط أبريل (مدفوع بالكامل)' : 'April rent (Paid in full)'}
              </p>
              <p className="mt-0.5 font-mono font-bold text-white tabular-nums">
                {isArabic ? '12,000 ج.م' : '12,000 EGP'}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-emerald-200">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isArabic ? 'مشاركة على واتساب' : 'Share via WhatsApp'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-white">
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isArabic ? 'طباعة / PDF رسمي' : 'Print / Save PDF'}</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Stage 04: Reports & Cash-flow SVG bar chart
  const chartBars = isArabic
    ? [
        { label: 'نوف', inH: 64, outH: 14 },
        { label: 'ديس', inH: 72, outH: 18 },
        { label: 'ينا', inH: 78, outH: 12 },
        { label: 'فبر', inH: 74, outH: 20 },
        { label: 'مار', inH: 84, outH: 16 },
        { label: 'أبر', inH: 92, outH: 14 },
      ]
    : [
        { label: 'Nov', inH: 64, outH: 14 },
        { label: 'Dec', inH: 72, outH: 18 },
        { label: 'Jan', inH: 78, outH: 12 },
        { label: 'Feb', inH: 74, outH: 20 },
        { label: 'Mar', inH: 84, outH: 16 },
        { label: 'Apr', inH: 92, outH: 14 },
      ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div>
          <p className="text-xs text-emerald-300">
            {isArabic ? 'التدفق النقدي وصافي الربح' : 'Monthly Cash-Flow & Net Profit'}
          </p>
          <h4 className="font-display text-base font-bold text-white">
            {isArabic ? 'صافي آخر 6 أشهر: 248,400 ج.م' : '6-Month Net Cash Flow: 248,400 EGP'}
          </h4>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          <span>CSV / Excel</span>
        </span>
      </div>

      {/* Crisp SVG Grouped Bar Chart */}
      <div className="rounded-xl border border-white/10 bg-[#091815]/90 p-4">
        <svg
          viewBox="0 0 360 130"
          className="h-36 w-full"
          role="img"
          aria-label={
            isArabic
              ? 'رسم بياني للتدفق النقدي الشهري: التحصيل مقابل المصروفات'
              : 'Monthly cash flow chart comparing collected rent against expenses'
          }
        >
          {[24, 54, 84, 108].map((y) => (
            <line
              key={y}
              x1="8"
              y1={y}
              x2="352"
              y2={y}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 3"
            />
          ))}
          {chartBars.map((bar, i) => {
            const baseX = 24 + i * 56;
            return (
              <g key={bar.label}>
                <rect
                  x={baseX}
                  y={108 - bar.inH}
                  width="16"
                  height={bar.inH}
                  rx="4"
                  fill="#34D399"
                />
                <rect
                  x={baseX + 20}
                  y={108 - bar.outH}
                  width="12"
                  height={bar.outH}
                  rx="3"
                  fill="#F87171"
                  fillOpacity="0.85"
                />
                <text
                  x={baseX + 16}
                  y="124"
                  textAnchor="middle"
                  fill="rgba(209,250,229,0.75)"
                  fontSize="10"
                >
                  {bar.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-emerald-100/75">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-emerald-400" />
              <span>{isArabic ? 'الإيجار المحصّل' : 'Collected Rent'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-red-400" />
              <span>{isArabic ? 'المصروفات' : 'Expenses'}</span>
            </span>
          </div>
          <span>{isArabic ? '6 تقارير جاهزة للتصدير' : '6 exportable reports'}</span>
        </div>
      </div>
    </div>
  );
}

export function OperationalLifecycleDiagram() {
  const locale = useLocale() as SupportedLocale;
  const copy = MARKETING_CONTENT[locale].lifecycle;
  const [activeStageId, setActiveStageId] =
    React.useState<LifecycleStage['id']>('portfolio');

  return (
    <section
      id="how-it-works"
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

        {/* Interactive 4-Stage Storyboard */}
        <div className="mt-9 grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sequential Steps Rail */}
          <div
            role="tablist"
            aria-label={copy.title}
            className="space-y-2.5 lg:col-span-5"
          >
            {copy.stages.map((stage) => {
              const Icon = STAGE_ICONS[stage.id];
              const isActive = stage.id === activeStageId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveStageId(stage.id)}
                  className={cn(
                    'w-full rounded-2xl border p-4 text-start transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:p-5',
                    isActive
                      ? 'border-brand bg-brand-subtle/60 shadow-xs dark:bg-brand-subtle'
                      : 'border-border/80 bg-card hover:border-brand/35',
                  )}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                        isActive
                          ? 'bg-brand text-brand-foreground'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-foreground sm:text-base">
                          {stage.title}
                        </h3>
                        <span className="font-mono text-xs font-bold text-brand tabular-nums">
                          0{stage.step}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {stage.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Tailored Product Visual Panel */}
          <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0F2D27] p-5 text-white shadow-[0_22px_54px_-18px_rgba(9,24,21,0.45)] sm:p-7 lg:sticky lg:top-24 lg:col-span-7">
            <StageVisualPreview stageId={activeStageId} locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
