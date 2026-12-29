'use client';

import * as React from 'react';
import type { MonthlyCashFlowPointDto, SupportedLocale } from '@eirady/shared';
import { useTranslations } from 'next-intl';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatEgp } from '@/lib/utils';

interface ChartDatum {
  month: string;
  monthLabel: string;
  expectedRent: number;
  collectedRent: number;
  expenses: number;
  netCashFlow: number;
  collectionRate: number;
}

export function formatYearMonthLabel(
  yearMonth: string,
  locale: SupportedLocale,
): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function formatCompactTick(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  return `${value}`;
}

function toChartData(
  series: readonly MonthlyCashFlowPointDto[],
  locale: SupportedLocale,
): ChartDatum[] {
  return series.map((item) => ({
    month: item.month,
    monthLabel: formatYearMonthLabel(item.month, locale),
    expectedRent: Number(item.expectedRent),
    collectedRent: Number(item.collectedRent),
    expenses: Number(item.expenses),
    netCashFlow: Number(item.netCashFlow),
    collectionRate: item.collectionRate,
  }));
}

interface CustomTooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
}

function FinancialTooltipCard({
  active,
  payload,
  label,
  locale,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  locale: SupportedLocale;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="glass-floating min-w-[160px] max-w-[calc(100vw-3rem)] rounded-2xl p-3 text-xs text-popover-foreground sm:p-3.5"
    >
      <p className="mb-2 border-b border-border/65 pb-1.5 font-semibold text-foreground">
        {label}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div
            key={entry.dataKey ?? entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatEgp(entry.value ?? 0, locale)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyIncomeExpensesChart({
  series,
  locale,
  height = 280,
}: {
  series: readonly MonthlyCashFlowPointDto[];
  locale: SupportedLocale;
  height?: number;
}) {
  const t = useTranslations('dashboard');
  const data = React.useMemo(() => toChartData(series, locale), [series, locale]);
  const barIdPrefix = React.useId();

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-muted-foreground"
        style={{ height }}
      >
        {t('charts.noChartData')}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Crisp Custom Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
          <span>{t('collectedRent')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
          <span>{t('totalExpenses')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-slate-400/60 dark:bg-slate-500/60" />
          <span>{t('expectedRent')}</span>
        </span>
      </div>

      <div dir="ltr" style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 6, right: 8, left: 0, bottom: 2 }}
            barGap={4}
          >
            <defs>
              <linearGradient id={`${barIdPrefix}-collected`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.72} />
              </linearGradient>
              <linearGradient id={`${barIdPrefix}-expenses`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.92} />
                <stop offset="100%" stopColor="#e11d48" stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="hsl(var(--border) / 0.65)"
            />
            <XAxis
              dataKey="monthLabel"
              interval="preserveStartEnd"
              minTickGap={12}
              tickLine={false}
              axisLine={false}
              tick={{
                fontSize: 11,
                fill: 'hsl(var(--muted-foreground))',
                fontFamily: 'var(--font-body), system-ui, sans-serif',
              }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={42}
              tickFormatter={formatCompactTick}
              tick={{
                fontSize: 11,
                fill: 'hsl(var(--muted-foreground))',
                fontFamily: 'var(--font-body), system-ui, sans-serif',
              }}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            />
            <Tooltip
              cursor={{ fill: 'hsl(var(--muted) / 0.45)' }}
              content={<FinancialTooltipCard locale={locale} />}
            />
            <Bar
              dataKey="expectedRent"
              name={t('expectedRent')}
              fill="#94a3b8"
              fillOpacity={0.45}
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey="collectedRent"
              name={t('collectedRent')}
              fill={`url(#${barIdPrefix}-collected)`}
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey="expenses"
              name={t('totalExpenses')}
              fill={`url(#${barIdPrefix}-expenses)`}
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function NetCashFlowTrendChart({
  series,
  locale,
  height = 280,
}: {
  series: readonly MonthlyCashFlowPointDto[];
  locale: SupportedLocale;
  height?: number;
}) {
  const t = useTranslations('dashboard');
  const data = React.useMemo(() => toChartData(series, locale), [series, locale]);
  const gradientId = React.useId();

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-muted-foreground"
        style={{ height }}
      >
        {t('charts.noChartData')}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" />
          <span>{t('netCashFlow')}</span>
        </span>
      </div>

      <div dir="ltr" style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 6, right: 8, left: 0, bottom: 2 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="hsl(var(--border))"
            />
            <XAxis
              dataKey="monthLabel"
              interval="preserveStartEnd"
              minTickGap={12}
              tickLine={false}
              axisLine={false}
              tick={{
                fontSize: 11,
                fill: 'hsl(var(--muted-foreground))',
                fontFamily: 'var(--font-body), system-ui, sans-serif',
              }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={42}
              tickFormatter={formatCompactTick}
              tick={{
                fontSize: 11,
                fill: 'hsl(var(--muted-foreground))',
                fontFamily: 'var(--font-body), system-ui, sans-serif',
              }}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            />
            <ReferenceLine
              y={0}
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="4 4"
              strokeOpacity={0.5}
            />
            <Tooltip content={<FinancialTooltipCard locale={locale} />} />
            <Area
              type="monotone"
              dataKey="netCashFlow"
              name={t('netCashFlow')}
              stroke="#10b981"
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
