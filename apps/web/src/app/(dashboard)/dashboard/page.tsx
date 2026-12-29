'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpLeft,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  DoorOpen,
  FileSignature,
  Info,
  Receipt,
  TrendingUp,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import {
  MonthlyIncomeExpensesChart,
  NetCashFlowTrendChart,
} from '@/components/dashboard/financial-charts';
import { OnboardingChecklistCard } from '@/components/dashboard/onboarding-checklist-card';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { RecordExpenseDialog } from '@/features/expenses/record-expense-dialog';
import { CreateLeaseDialog } from '@/features/leases/create-lease-dialog';
import { RecordPaymentDialog } from '@/features/payments/record-payment-dialog';
import { useProperties } from '@/features/properties/hooks';
import {
  getDateRangeForPreset,
  useDashboardSummary,
  type DatePresetKey,
} from '@/features/reports/hooks';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const PRESET_KEYS: readonly DatePresetKey[] = [
  'currentMonth',
  'lastMonth',
  'thisQuarter',
  'yearToDate',
  'custom',
];

function MetricInfoTooltip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={text}
          />
        }
      >
        <Info className="h-3.5 w-3.5" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs leading-relaxed">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

export default function FinancialDashboardPage() {
  const t = useTranslations('dashboard');
  const tProp = useTranslations('properties');
  const tPay = useTranslations('payments');
  const tExp = useTranslations('expenses');
  const tLeases = useTranslations('leases');
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const ArrowCorner = locale === 'ar' ? ArrowUpLeft : ArrowUpRight;

  const initialBounds = React.useMemo(
    () => getDateRangeForPreset('currentMonth'),
    [],
  );
  const [preset, setPreset] = React.useState<DatePresetKey>('currentMonth');
  const [fromDate, setFromDate] = React.useState(initialBounds.fromDate);
  const [toDate, setToDate] = React.useState(initialBounds.toDate);
  const [propertyId, setPropertyId] = React.useState('');

  // Quick action dialogs
  const [paymentDialogOpen, setPaymentDialogOpen] = React.useState(false);
  const [quickPayLeaseId, setQuickPayLeaseId] = React.useState<
    string | undefined
  >(undefined);
  const [quickPayAmount, setQuickPayAmount] = React.useState<
    number | undefined
  >(undefined);
  const [expenseDialogOpen, setExpenseDialogOpen] = React.useState(false);
  const [leaseDialogOpen, setLeaseDialogOpen] = React.useState(false);

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const dashboardQuery = useDashboardSummary({
    fromDate,
    toDate,
    propertyId: propertyId || undefined,
    chartMonths: 6,
  });

  const handleSelectPreset = (nextPreset: DatePresetKey) => {
    setPreset(nextPreset);
    if (nextPreset !== 'custom') {
      const range = getDateRangeForPreset(nextPreset);
      setFromDate(range.fromDate);
      setToDate(range.toDate);
    }
  };

  const openQuickPayment = (leaseId?: string, amount?: number) => {
    setQuickPayLeaseId(leaseId);
    setQuickPayAmount(amount);
    setPaymentDialogOpen(true);
  };

  const activeProperties = propertiesQuery.data?.data ?? [];
  const data = dashboardQuery.data;
  const kpis = data?.kpis;
  const netCashFlowNum = Number(kpis?.netCashFlow ?? 0);
  const overdueNum = Number(kpis?.overdueRent ?? 0);

  return (
    <div className="space-y-6">
      {/* Header & Quick Financial Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {t('title')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Button size="sm" onClick={() => openQuickPayment()} className="gap-1.5">
            <Wallet className="h-4 w-4 shrink-0" />
            <span className="truncate">{tPay('recordPayment')}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpenseDialogOpen(true)}
            className="gap-1.5"
          >
            <Receipt className="h-4 w-4 shrink-0" />
            <span className="truncate">{tExp('recordExpense')}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLeaseDialogOpen(true)}
            className="gap-1.5"
          >
            <FileSignature className="h-4 w-4 shrink-0" />
            <span className="truncate">{tLeases('addLease')}</span>
          </Button>
          <Button
            render={<Link href="/reports" />}
            nativeButton={false}
            size="sm"
            variant="ghost"
            className="gap-1.5"
          >
            <BarChart3 className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{t('queues.viewAllReports')}</span>
          </Button>
        </div>
      </div>

      <OnboardingChecklistCard />

      {/* Period Preset & Property Filter Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-3.5 sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="glass-subtle flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {PRESET_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                  preset === key
                    ? 'bg-linear-to-b from-brand to-primary text-brand-foreground shadow-brand-glow'
                    : 'text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/[0.06]',
                )}
              >
                {t(`presets.${key}`)}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {preset === 'custom' ? (
              <div className="grid w-full grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:flex sm:w-auto">
                <div className="w-full sm:w-40">
                  <DatePicker
                    value={fromDate}
                    onChange={(v) => {
                      if (v) setFromDate(v);
                    }}
                    max={toDate}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="w-full sm:w-40">
                  <DatePicker
                    value={toDate}
                    onChange={(v) => {
                      if (v) setToDate(v);
                    }}
                    min={fromDate}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            ) : (
              <span className="glass-subtle w-fit rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground tabular-nums">
                {formatCairoDate(fromDate, locale)} —{' '}
                {formatCairoDate(toDate, locale)}
              </span>
            )}

            <div className="w-full sm:w-52">
              <Select
                items={{
                  __all__: t('allProperties'),
                  ...Object.fromEntries(
                    activeProperties.map((p) => [p.id, p.name]),
                  ),
                }}
                value={propertyId || '__all__'}
                onValueChange={(v) =>
                  setPropertyId(!v || v === '__all__' ? '' : v)
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">
                    {t('allProperties')}
                  </SelectItem>
                  {activeProperties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {dashboardQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      ) : dashboardQuery.isError || !data || !kpis ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void dashboardQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Architectural Lead Financial Band: Net Cash Flow + Collection Rate + Occupancy */}
          <Card className="relative overflow-hidden">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-brand to-transparent opacity-85"
            />
            <div className="grid divide-y divide-border/65 lg:grid-cols-12 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
              {/* Primary Cash Flow Focus */}
              <div className="flex flex-col justify-between bg-linear-to-br from-emerald-500/[0.07] via-transparent to-transparent p-5 sm:p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                    <span>{t('netCashFlow')}</span>
                    <MetricInfoTooltip text={t('tooltips.netCashFlow')} />
                  </span>
                  <Badge
                    variant={netCashFlowNum >= 0 ? 'positive' : 'destructive'}
                    className="gap-1 tabular-nums"
                  >
                    {netCashFlowNum >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    <span>{kpis.collectionRate}%</span>
                  </Badge>
                </div>

                <div className="mt-3">
                  <p
                    className={cn(
                      'font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl',
                      netCashFlowNum >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-destructive',
                    )}
                  >
                    {formatEgp(kpis.netCashFlow, locale)}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/65 pt-4 text-xs">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 text-muted-foreground">
                      <span className="truncate">{t('collectedRent')}</span>
                      <MetricInfoTooltip text={t('tooltips.collectedRent')} />
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-emerald-700 tabular-nums sm:text-base dark:text-emerald-400">
                      {formatEgp(kpis.collectedRent, locale)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 text-muted-foreground">
                      <span className="truncate">{t('totalExpenses')}</span>
                      <MetricInfoTooltip text={t('tooltips.totalExpenses')} />
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-rose-600 tabular-nums sm:text-base dark:text-rose-400">
                      {formatEgp(kpis.totalExpenses, locale)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Collection Rate & Expected vs Settled */}
              <div className="flex flex-col justify-between bg-white/25 p-5 dark:bg-white/[0.02] sm:p-6 lg:col-span-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                    <span>{t('collectionRate')}</span>
                    <MetricInfoTooltip text={t('tooltips.collectionRate')} />
                  </span>
                  <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                    {kpis.collectionRate}%
                  </span>
                </div>

                <div className="my-4 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary/80 ring-1 ring-inset ring-black/5 dark:ring-white/5">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.4)] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, kpis.collectionRate))}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <span>{t('expectedRent')}:</span>
                      <strong className="text-foreground">
                        {formatEgp(kpis.expectedRent, locale)}
                      </strong>
                    </span>
                  </div>
                </div>

                <Separator className="my-1 opacity-60" />

                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <span>{t('overdueRent')}</span>
                    <MetricInfoTooltip text={t('tooltips.overdueRent')} />
                  </span>
                  <span
                    className={cn(
                      'font-semibold tabular-nums',
                      overdueNum > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400',
                    )}
                  >
                    {formatEgp(kpis.overdueRent, locale)}
                  </span>
                </div>
              </div>

              {/* Portfolio Occupancy Summary (4 Portfolio KPIs) */}
              <div className="flex flex-col justify-between bg-white/40 p-5 dark:bg-white/[0.035] sm:p-6 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('occupancyRate')}
                  </span>
                  <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                    {kpis.occupancyRate}%
                  </span>
                </div>

                <div className="my-4 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary/80 ring-1 ring-inset ring-black/5 dark:ring-white/5">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-brand to-emerald-400 shadow-[0_0_12px_hsl(var(--brand)/0.4)] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, kpis.occupancyRate))}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>
                      {t('occupiedUnits')}:{' '}
                      <strong className="text-foreground">
                        {kpis.occupiedUnits}
                      </strong>
                    </span>
                    <span>
                      {t('vacantUnits')}:{' '}
                      <strong className="text-amber-600 dark:text-amber-400">
                        {kpis.vacantUnits}
                      </strong>
                    </span>
                  </div>
                </div>

                <Separator className="my-1" />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <Link
                    href="/properties"
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-brand"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>
                      {t('totalProperties')}: <strong>{kpis.totalProperties}</strong>
                    </span>
                  </Link>
                  <Link
                    href="/units"
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-brand"
                  >
                    <DoorOpen className="h-3.5 w-3.5" />
                    <span>
                      {t('totalUnits')}: <strong>{kpis.totalUnits}</strong>
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </Card>

          {/* Maintenance Operations Quick Strip */}
          {data.maintenanceSummary &&
          data.maintenanceSummary.openCount +
            data.maintenanceSummary.inProgressCount >
            0 ? (
            <Link
              href="/maintenance?status=OPEN"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/85 px-4 py-3 text-xs transition-colors hover:border-brand/40 hover:bg-muted/35"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Wrench className="size-4" />
                </span>
                <span className="font-semibold text-foreground">
                  {t('maintenanceStripTitle')}
                </span>
                <Badge variant="neutral" className="tabular-nums">
                  {t('maintenanceStripOpen', {
                    count: data.maintenanceSummary.openCount,
                  })}
                </Badge>
                <Badge variant="neutral" className="tabular-nums">
                  {t('maintenanceStripInProgress', {
                    count: data.maintenanceSummary.inProgressCount,
                  })}
                </Badge>
                {data.maintenanceSummary.urgentCount > 0 ? (
                  <Badge variant="destructive" className="tabular-nums">
                    {t('maintenanceStripUrgent', {
                      count: data.maintenanceSummary.urgentCount,
                    })}
                  </Badge>
                ) : null}
              </div>
              <span className="font-medium text-brand">
                {t('maintenanceStripCta')}
              </span>
            </Link>
          ) : null}

          {/* 4 Focused Financial KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="glass-panel-interactive">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span>{t('expectedRent')}</span>
                  <MetricInfoTooltip text={t('tooltips.expectedRent')} />
                </CardTitle>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20">
                  <CalendarClock className="h-4 w-4" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="font-display text-xl font-bold tabular-nums sm:text-2xl">
                  {formatEgp(kpis.expectedRent, locale)}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel-interactive">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span>{t('collectedRent')}</span>
                  <MetricInfoTooltip text={t('tooltips.collectedRent')} />
                </CardTitle>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/25 dark:text-emerald-400">
                  <Banknote className="h-4 w-4" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="font-display text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl dark:text-emerald-400">
                  {formatEgp(kpis.collectedRent, locale)}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel-interactive">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span>{t('outstandingRent')}</span>
                  <MetricInfoTooltip text={t('tooltips.outstandingRent')} />
                </CardTitle>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/25 dark:text-amber-400">
                  <Wallet className="h-4 w-4" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="font-display text-xl font-bold text-amber-700 tabular-nums sm:text-2xl dark:text-amber-400">
                  {formatEgp(kpis.outstandingRent, locale)}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel-interactive">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span>{t('overdueRent')}</span>
                  <MetricInfoTooltip text={t('tooltips.overdueRent')} />
                </CardTitle>
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1',
                    overdueNum > 0
                      ? 'bg-red-500/12 text-red-600 ring-red-500/25 dark:text-red-400'
                      : 'bg-emerald-500/12 text-emerald-600 ring-emerald-500/25 dark:text-emerald-400',
                  )}
                >
                  <AlertTriangle className="h-4 w-4" />
                </span>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    'font-display text-xl font-bold tabular-nums sm:text-2xl',
                    overdueNum > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400',
                  )}
                >
                  {formatEgp(kpis.overdueRent, locale)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Interactive Financial Charts (Recharts) */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-base font-semibold">
                  {t('charts.incomeVsExpenses')}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('charts.incomeVsExpensesDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <MonthlyIncomeExpensesChart
                  series={data.monthlySeries}
                  locale={locale}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-base font-semibold">
                  {t('charts.netCashFlowTrend')}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('charts.netCashFlowTrendDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <NetCashFlowTrendChart
                  series={data.monthlySeries}
                  locale={locale}
                />
              </CardContent>
            </Card>
          </div>

          {/* Actionable Operational Queues: Overdue + Upcoming */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Overdue Rent Queue */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  <CardTitle className="font-display text-base font-semibold">
                    {t('queues.overdueTitle')}
                  </CardTitle>
                </div>
                <Link
                  href="/rent-schedules"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <span>{tNav('rentSchedules')}</span>
                  <ArrowCorner className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="flex-1 p-0">
                {data.overdueQueue.length === 0 ? (
                  <div className="flex items-center gap-2 px-6 py-8 text-xs text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{t('queues.overdueEmpty')}</span>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {data.overdueQueue.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/leases/${item.leaseId}`}
                              className="truncate text-sm font-semibold text-foreground hover:text-brand"
                            >
                              {item.tenantName}
                            </Link>
                            <RentScheduleStatusBadge
                              status={item.status}
                              isOverdueRemainder={item.isOverdueRemainder}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {item.propertyName} — {item.unitNumber} ·{' '}
                            {formatCairoDate(item.dueDate, locale)} (
                            <span className="font-medium text-red-600 dark:text-red-400">
                              {t('queues.daysOverdue', {
                                days: item.daysOverdue,
                              })}
                            </span>
                            )
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
                          <span className="font-display text-sm font-bold text-red-600 tabular-nums dark:text-red-400">
                            {formatEgp(item.outstandingAmount, locale)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs"
                            onClick={() =>
                              openQuickPayment(
                                item.leaseId,
                                Number(item.outstandingAmount),
                              )
                            }
                          >
                            {t('queues.collectNow')}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Upcoming Obligations (Next 30 Days) */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-brand" />
                  <CardTitle className="font-display text-base font-semibold">
                    {t('queues.upcomingTitle')}
                  </CardTitle>
                </div>
                <Link
                  href="/rent-schedules"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <span>{tNav('rentSchedules')}</span>
                  <ArrowCorner className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="flex-1 p-0">
                {data.upcomingObligations.length === 0 ? (
                  <p className="px-6 py-8 text-xs text-muted-foreground">
                    {t('queues.upcomingEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {data.upcomingObligations.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/leases/${item.leaseId}`}
                              className="truncate text-sm font-semibold text-foreground hover:text-brand"
                            >
                              {item.tenantName}
                            </Link>
                            <Badge variant="outline" className="text-[11px] tabular-nums">
                              {item.daysUntilDue === 0
                                ? t('queues.dueToday')
                                : t('queues.dueInDays', {
                                    days: item.daysUntilDue,
                                  })}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {item.propertyName} — {item.unitNumber} ·{' '}
                            {formatCairoDate(item.dueDate, locale)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
                          <span className="font-display text-sm font-bold text-foreground tabular-nums">
                            {formatEgp(item.outstandingAmount, locale)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs"
                            onClick={() =>
                              openQuickPayment(
                                item.leaseId,
                                Number(item.outstandingAmount),
                              )
                            }
                          >
                            {t('queues.collectNow')}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Property-Level Financial Summary Table */}
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <CardTitle className="font-display text-base font-semibold">
                {t('queues.propertySummaryTitle')}
              </CardTitle>
              <Link
                href="/reports?tab=property-profitability"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
              >
                <span>{t('queues.viewAllReports')}</span>
                <ArrowCorner className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {data.propertySummaries.length === 0 ? (
                <p className="px-6 py-8 text-xs text-muted-foreground">
                  {t('queues.propertySummaryEmpty')}
                </p>
              ) : (
                <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tProp('name')}</TableHead>
                        <TableHead>{tProp('unitsSummary')}</TableHead>
                        <TableHead className="text-end">
                          {t('expectedRent')}
                        </TableHead>
                        <TableHead className="text-end">
                          {t('collectedRent')}
                        </TableHead>
                        <TableHead className="text-end">
                          {t('outstandingRent')}
                        </TableHead>
                        <TableHead className="text-end">
                          {t('totalExpenses')}
                        </TableHead>
                        <TableHead className="text-end">
                          {t('netCashFlow')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.propertySummaries.map((prop) => {
                        const propNet = Number(prop.netCashFlow);
                        return (
                          <TableRow key={prop.propertyId}>
                            <TableCell>
                              <Link
                                href={`/properties/${prop.propertyId}`}
                                className="font-semibold text-foreground hover:text-brand"
                              >
                                {prop.propertyName}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {prop.city}
                                {prop.district ? ` — ${prop.district}` : ''}
                              </p>
                            </TableCell>
                            <TableCell className="tabular-nums">
                              <div className="w-28 space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span>
                                    {prop.occupiedUnits}/{prop.totalUnits}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {prop.occupancyRate}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                                  <div
                                    className="h-full rounded-full bg-brand"
                                    style={{ width: `${prop.occupancyRate}%` }}
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-end text-xs tabular-nums">
                              {formatEgp(prop.expectedRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatEgp(prop.collectedRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs text-amber-700 tabular-nums dark:text-amber-400">
                              {formatEgp(prop.outstandingRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs text-rose-600 tabular-nums dark:text-rose-400">
                              {formatEgp(prop.expenses, locale)}
                            </TableCell>
                            <TableCell
                              className={cn(
                                'text-end text-xs font-bold tabular-nums',
                                propNet >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-destructive',
                              )}
                            >
                              {formatEgp(prop.netCashFlow, locale)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
              )}
            </CardContent>
          </Card>

          {/* Recent Posted Payments Feed */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <CardTitle className="font-display text-base font-semibold">
                {t('queues.recentPaymentsTitle')}
              </CardTitle>
              <Link
                href="/payments"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
              >
                <span>{tNav('payments')}</span>
                <ArrowCorner className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {data.recentPayments.length === 0 ? (
                <p className="px-6 py-8 text-xs text-muted-foreground">
                  {t('queues.recentPaymentsEmpty')}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {data.recentPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {pay.tenantName}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {pay.propertyName} — {pay.unitNumber} ·{' '}
                          {formatCairoDate(pay.paymentDate, locale)} ·{' '}
                          {tLeases(`paymentMethods.${pay.paymentMethod}`)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
                        <span className="font-display text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                          {formatEgp(pay.amount, locale)}
                        </span>
                        <Button
                          render={<Link href={`/payments/${pay.id}/receipt`} />}
                          nativeButton={false}
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2.5 text-xs"
                        >
                          {tPay('viewReceipt')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Quick Action Modals */}
      <RecordPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        defaultLeaseId={quickPayLeaseId}
        defaultAmount={quickPayAmount}
      />
      <RecordExpenseDialog
        open={expenseDialogOpen}
        onOpenChange={setExpenseDialogOpen}
      />
      <CreateLeaseDialog
        open={leaseDialogOpen}
        onOpenChange={setLeaseDialogOpen}
      />
    </div>
  );
}
