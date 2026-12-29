'use client';

import * as React from 'react';
import {
  ExpenseCategory,
  FinancialReportType,
  isBasicFreeReport,
  PaymentMethod,
  PlanCode,
  RentScheduleStatus,
  ReportExportFormat,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Building2,
  CalendarRange,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  Receipt,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  MonthlyIncomeExpensesChart,
  formatYearMonthLabel,
} from '@/components/dashboard/financial-charts';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { UpgradeGate } from '@/components/billing/upgrade-gate';
import { useEntitlements } from '@/features/billing/hooks';
import { useProperties } from '@/features/properties/hooks';
import {
  downloadReportExport,
  getCairoTodayIso,
  getDateRangeForPreset,
  useExpensesReport,
  useMonthlyCashFlowReport,
  useOutstandingBalancesReport,
  useOverdueRentReport,
  usePropertyProfitabilityReport,
  useRentCollectionReport,
  type FinancialReportFilters,
} from '@/features/reports/hooks';
import { useTenants } from '@/features/tenants/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const REPORT_TABS: ReadonlyArray<{
  id: FinancialReportType;
  labelKey:
    | 'rentCollection'
    | 'outstandingBalances'
    | 'overdueRent'
    | 'expenses'
    | 'propertyProfitability'
    | 'monthlyCashFlow';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: FinancialReportType.RENT_COLLECTION,
    labelKey: 'rentCollection',
    icon: Banknote,
  },
  {
    id: FinancialReportType.OUTSTANDING_BALANCES,
    labelKey: 'outstandingBalances',
    icon: Wallet,
  },
  {
    id: FinancialReportType.OVERDUE_RENT,
    labelKey: 'overdueRent',
    icon: AlertTriangle,
  },
  {
    id: FinancialReportType.EXPENSES,
    labelKey: 'expenses',
    icon: Receipt,
  },
  {
    id: FinancialReportType.PROPERTY_PROFITABILITY,
    labelKey: 'propertyProfitability',
    icon: Building2,
  },
  {
    id: FinancialReportType.MONTHLY_CASH_FLOW,
    labelKey: 'monthlyCashFlow',
    icon: BarChart3,
  },
];

const PAYMENT_METHODS = Object.values(PaymentMethod);
const EXPENSE_CATEGORIES = Object.values(ExpenseCategory);
const UNPAID_STATUSES: readonly RentScheduleStatus[] = [
  RentScheduleStatus.OVERDUE,
  RentScheduleStatus.PARTIALLY_PAID,
  RentScheduleStatus.DUE,
];

function isValidReportTab(value: string | null): value is FinancialReportType {
  return REPORT_TABS.some((t) => t.id === value);
}

export function ReportsWorkspace() {
  const searchParams = useSearchParams();
  const initialParamTab = searchParams.get('tab');

  const tRep = useTranslations('reports');
  const tDash = useTranslations('dashboard');
  const tProp = useTranslations('properties');
  const tPay = useTranslations('payments');
  const tExp = useTranslations('expenses');
  const tLeases = useTranslations('leases');
  const tSched = useTranslations('rentSchedules');
  const tBill = useTranslations('billing');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const todayIso = React.useMemo(() => getCairoTodayIso(), []);
  const currentMonth = React.useMemo(
    () => getDateRangeForPreset('currentMonth'),
    [],
  );
  const currentYear = todayIso.slice(0, 4);

  const [activeTab, setActiveTab] = React.useState<FinancialReportType>(
    isValidReportTab(initialParamTab)
      ? initialParamTab
      : FinancialReportType.RENT_COLLECTION,
  );

  // Filter states
  const [fromDate, setFromDate] = React.useState(currentMonth.fromDate);
  const [toDate, setToDate] = React.useState(currentMonth.toDate);
  const [asOfDate, setAsOfDate] = React.useState(todayIso);
  const [propertyId, setPropertyId] = React.useState('');
  const [unitId, setUnitId] = React.useState('');
  const [tenantId, setTenantId] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | ''>(
    '',
  );
  const [category, setCategory] = React.useState<ExpenseCategory | ''>('');
  const [status, setStatus] = React.useState<RentScheduleStatus | ''>('');
  const [exportingFormat, setExportingFormat] =
    React.useState<ReportExportFormat | null>(null);

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const unitsQuery = useUnits({
    propertyId: propertyId || undefined,
    limit: 200,
  });
  const tenantsQuery = useTenants({ limit: 200 });

  React.useEffect(() => {
    setUnitId('');
  }, [propertyId]);

  const handleTabChange = (nextTab: FinancialReportType) => {
    setActiveTab(nextTab);
    if (nextTab === FinancialReportType.MONTHLY_CASH_FLOW) {
      setFromDate(`${currentYear}-01-01`);
      setToDate(`${currentYear}-12-31`);
    } else if (
      activeTab === FinancialReportType.MONTHLY_CASH_FLOW &&
      fromDate === `${currentYear}-01-01` &&
      toDate === `${currentYear}-12-31`
    ) {
      setFromDate(currentMonth.fromDate);
      setToDate(currentMonth.toDate);
    }
  };

  const resetFilters = () => {
    setPropertyId('');
    setUnitId('');
    setTenantId('');
    setPaymentMethod('');
    setCategory('');
    setStatus('');
    setAsOfDate(todayIso);
    if (activeTab === FinancialReportType.MONTHLY_CASH_FLOW) {
      setFromDate(`${currentYear}-01-01`);
      setToDate(`${currentYear}-12-31`);
    } else {
      setFromDate(currentMonth.fromDate);
      setToDate(currentMonth.toDate);
    }
  };

  // Build active filter object per tab
  const activeFilters: FinancialReportFilters = React.useMemo(() => {
    const base: FinancialReportFilters = {
      propertyId: propertyId || undefined,
    };

    if (
      activeTab === FinancialReportType.OUTSTANDING_BALANCES ||
      activeTab === FinancialReportType.OVERDUE_RENT
    ) {
      return {
        ...base,
        asOfDate,
        unitId: unitId || undefined,
        tenantId: tenantId || undefined,
        ...(activeTab === FinancialReportType.OUTSTANDING_BALANCES && status
          ? { status }
          : {}),
      };
    }

    if (activeTab === FinancialReportType.RENT_COLLECTION) {
      return {
        ...base,
        fromDate,
        toDate,
        unitId: unitId || undefined,
        tenantId: tenantId || undefined,
        paymentMethod: paymentMethod || undefined,
      };
    }

    if (activeTab === FinancialReportType.EXPENSES) {
      return {
        ...base,
        fromDate,
        toDate,
        unitId: unitId || undefined,
        category: category || undefined,
        paymentMethod: paymentMethod || undefined,
      };
    }

    return {
      ...base,
      fromDate,
      toDate,
    };
  }, [
    activeTab,
    asOfDate,
    category,
    fromDate,
    paymentMethod,
    propertyId,
    status,
    tenantId,
    toDate,
    unitId,
  ]);

  const entitlementsQuery = useEntitlements();
  const effectivePlan = entitlementsQuery.data?.effectivePlan ?? PlanCode.PRO;
  const canViewAllReports = entitlementsQuery.data?.features.reportsAll ?? true;
  const canExportReports =
    entitlementsQuery.data?.features.reportsExport ?? true;
  const isActiveTabLocked = !canViewAllReports && !isBasicFreeReport(activeTab);

  // Execute only the active report query (and skip gated advanced reports on Free)
  const rentCollectionQuery = useRentCollectionReport(
    activeFilters,
    activeTab === FinancialReportType.RENT_COLLECTION,
  );
  const outstandingQuery = useOutstandingBalancesReport(
    activeFilters,
    activeTab === FinancialReportType.OUTSTANDING_BALANCES,
  );
  const overdueQuery = useOverdueRentReport(
    activeFilters,
    activeTab === FinancialReportType.OVERDUE_RENT,
  );
  const expensesQuery = useExpensesReport(
    activeFilters,
    canViewAllReports && activeTab === FinancialReportType.EXPENSES,
  );
  const profitabilityQuery = usePropertyProfitabilityReport(
    activeFilters,
    canViewAllReports &&
      activeTab === FinancialReportType.PROPERTY_PROFITABILITY,
  );
  const cashFlowQuery = useMonthlyCashFlowReport(
    activeFilters,
    canViewAllReports && activeTab === FinancialReportType.MONTHLY_CASH_FLOW,
  );

  const handleExport = async (format: ReportExportFormat) => {
    if (!canExportReports) {
      openUpgradeDialog({
        entitlement: {
          feature: 'reportsExport',
          currentPlan: effectivePlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return;
    }
    if (isActiveTabLocked) {
      openUpgradeDialog({
        entitlement: {
          feature: 'reportsAll',
          currentPlan: effectivePlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return;
    }
    setExportingFormat(format);
    try {
      await downloadReportExport({
        reportType: activeTab,
        format,
        locale,
        filters: activeFilters,
      });
      toast.success(tRep('exportSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setExportingFormat(null);
    }
  };

  const activeTabMeta =
    REPORT_TABS.find((t) => t.id === activeTab) ?? REPORT_TABS[0]!;
  const properties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];
  const tenants = tenantsQuery.data?.data ?? [];

  const isAsOfTab =
    activeTab === FinancialReportType.OUTSTANDING_BALANCES ||
    activeTab === FinancialReportType.OVERDUE_RENT;
  const showUnitFilter =
    activeTab === FinancialReportType.RENT_COLLECTION ||
    activeTab === FinancialReportType.OUTSTANDING_BALANCES ||
    activeTab === FinancialReportType.OVERDUE_RENT ||
    activeTab === FinancialReportType.EXPENSES;
  const showTenantFilter =
    activeTab === FinancialReportType.RENT_COLLECTION ||
    activeTab === FinancialReportType.OUTSTANDING_BALANCES ||
    activeTab === FinancialReportType.OVERDUE_RENT;
  const showMethodFilter =
    activeTab === FinancialReportType.RENT_COLLECTION ||
    activeTab === FinancialReportType.EXPENSES;
  const showCategoryFilter = activeTab === FinancialReportType.EXPENSES;
  const showStatusFilter =
    activeTab === FinancialReportType.OUTSTANDING_BALANCES;

  return (
    <div className="space-y-6">
      {/* Header & Server Export Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {tRep('title')}
          </h1>
          <p className="text-sm text-muted-foreground">{tRep('subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport(ReportExportFormat.CSV)}
            className="gap-1.5"
          >
            {exportingFormat === ReportExportFormat.CSV ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : !canExportReports ? (
              <Lock className="h-3.5 w-3.5 opacity-80" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>
              {exportingFormat === ReportExportFormat.CSV
                ? tRep('exporting')
                : tRep('exportCsv')}
            </span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport(ReportExportFormat.XLSX)}
            className="gap-1.5"
          >
            {exportingFormat === ReportExportFormat.XLSX ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : !canExportReports ? (
              <Lock className="h-3.5 w-3.5 opacity-80" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            <span>
              {exportingFormat === ReportExportFormat.XLSX
                ? tRep('exporting')
                : tRep('exportXlsx')}
            </span>
          </Button>
        </div>
      </div>

      {/* 6 Report Navigation Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          const isLocked = !canViewAllReports && !isBasicFreeReport(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all',
                isSelected
                  ? 'bg-linear-to-b from-brand to-primary text-brand-foreground shadow-brand-glow'
                  : 'glass-panel text-muted-foreground hover:border-brand/40 hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tRep(`tabs.${tab.labelKey}`)}</span>
              {isLocked ? <Lock className="h-3 w-3 opacity-75" /> : null}
            </button>
          );
        })}
      </div>

      {isActiveTabLocked ? (
        <UpgradeGate
          feature="reportsAll"
          currentPlan={effectivePlan}
          requiredPlan={PlanCode.STARTER}
          title={tRep(`tabs.${activeTabMeta.labelKey}`)}
          description={tBill('upgradeDialog.featureReportsAll')}
        />
      ) : null}

      {/* Report Description & Contextual Filters */}
      {!isActiveTabLocked ? (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="font-display text-base font-semibold">
                {tRep(`tabs.${activeTabMeta.labelKey}`)}
              </CardTitle>
              <CardDescription className="text-xs">
                {tRep(`descriptions.${activeTabMeta.labelKey}`)}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs text-muted-foreground"
              onClick={resetFilters}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{tRep('resetFilters')}</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="border-t border-border/70 pt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {isAsOfTab ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tRep('asOfDate')}
                </span>
                <DatePicker
                  value={asOfDate}
                  onChange={(v) => {
                    if (v) setAsOfDate(v);
                  }}
                  className="h-9 text-xs"
                />
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {tRep('fromDate')}
                  </span>
                  <DatePicker
                    value={fromDate}
                    onChange={(v) => {
                      if (v) setFromDate(v);
                    }}
                    max={toDate}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {tRep('toDate')}
                  </span>
                  <DatePicker
                    value={toDate}
                    onChange={(v) => {
                      if (v) setToDate(v);
                    }}
                    min={fromDate}
                    className="h-9 text-xs"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">
                {tLeases('property')}
              </span>
              <Select
                items={{
                  __all__: tRep('allProperties'),
                  ...Object.fromEntries(properties.map((p) => [p.id, p.name])),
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
                    {tRep('allProperties')}
                  </SelectItem>
                  {properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {showUnitFilter ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tLeases('unit')}
                </span>
                <Select
                  items={{
                    __all__: tRep('allUnits'),
                    ...Object.fromEntries(
                      units.map((u) => [u.id, u.unitNumber]),
                    ),
                  }}
                  value={unitId || '__all__'}
                  onValueChange={(v) =>
                    setUnitId(!v || v === '__all__' ? '' : v)
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">{tRep('allUnits')}</SelectItem>
                    {units.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.unitNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {showTenantFilter ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tLeases('tenant')}
                </span>
                <Select
                  items={{
                    __all__: tRep('allTenants'),
                    ...Object.fromEntries(
                      tenants.map((tn) => [tn.id, tn.fullName]),
                    ),
                  }}
                  value={tenantId || '__all__'}
                  onValueChange={(v) =>
                    setTenantId(!v || v === '__all__' ? '' : v)
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {tRep('allTenants')}
                    </SelectItem>
                    {tenants.map((tn) => (
                      <SelectItem key={tn.id} value={tn.id}>
                        {tn.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {showMethodFilter ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tPay('paymentMethod')}
                </span>
                <Select
                  items={{
                    __all__: tRep('allMethods'),
                    ...Object.fromEntries(
                      PAYMENT_METHODS.map((pm) => [
                        pm,
                        tLeases(`paymentMethods.${pm}`),
                      ]),
                    ),
                  }}
                  value={paymentMethod || '__all__'}
                  onValueChange={(v) =>
                    setPaymentMethod(
                      !v || v === '__all__' ? '' : (v as PaymentMethod),
                    )
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {tRep('allMethods')}
                    </SelectItem>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {tLeases(`paymentMethods.${pm}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {showCategoryFilter ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tExp('category')}
                </span>
                <Select
                  items={{
                    __all__: tRep('allCategories'),
                    ...Object.fromEntries(
                      EXPENSE_CATEGORIES.map((cat) => [
                        cat,
                        tExp(`categories.${cat}`),
                      ]),
                    ),
                  }}
                  value={category || '__all__'}
                  onValueChange={(v) =>
                    setCategory(
                      !v || v === '__all__' ? '' : (v as ExpenseCategory),
                    )
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {tRep('allCategories')}
                    </SelectItem>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {tExp(`categories.${cat}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {showStatusFilter ? (
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {tSched('status')}
                </span>
                <Select
                  items={{
                    __all__: tRep('allStatuses'),
                    ...Object.fromEntries(
                      UNPAID_STATUSES.map((st) => [
                        st,
                        tSched(`statuses.${st}`),
                      ]),
                    ),
                  }}
                  value={status || '__all__'}
                  onValueChange={(v) =>
                    setStatus(
                      !v || v === '__all__' ? '' : (v as RentScheduleStatus),
                    )
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {tRep('allStatuses')}
                    </SelectItem>
                    {UNPAID_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {tSched(`statuses.${st}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
      ) : null}

      {/* ================================================================= */}
      {/* TAB 1: Rent Collection Report                                     */}
      {/* ================================================================= */}
      {activeTab === FinancialReportType.RENT_COLLECTION ? (
        rentCollectionQuery.isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : rentCollectionQuery.data ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryKpi
                label={tDash('expectedRent')}
                value={formatEgp(
                  rentCollectionQuery.data.summary.expectedRent,
                  locale,
                )}
              />
              <SummaryKpi
                label={tDash('collectedRent')}
                value={formatEgp(
                  rentCollectionQuery.data.summary.collectedRent,
                  locale,
                )}
                tone="positive"
              />
              <SummaryKpi
                label={tRep('metrics.unallocatedCredit')}
                value={formatEgp(
                  rentCollectionQuery.data.summary.unallocatedCredit,
                  locale,
                )}
                tone="warning"
              />
              <SummaryKpi
                label={tDash('collectionRate')}
                value={`${rentCollectionQuery.data.summary.collectionRate}%`}
                subtext={`${tRep('metrics.paymentsCount')}: ${rentCollectionQuery.data.summary.paymentsCount}`}
              />
            </div>

            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {rentCollectionQuery.data.rows.length === 0 ? (
                  <EmptyReportNotice text={tRep('emptyState')} />
                ) : (
                  <div className="table-scrollbar overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{tPay('paymentDate')}</TableHead>
                          <TableHead>{tLeases('tenant')}</TableHead>
                          <TableHead>{tPay('propertyUnit')}</TableHead>
                          <TableHead>{tPay('paymentMethod')}</TableHead>
                          <TableHead className="text-end">
                            {tPay('amount')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tPay('allocatedAmount')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tPay('unallocatedCredit')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tCommon('actions')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rentCollectionQuery.data.rows.map((row) => (
                          <TableRow key={row.paymentId}>
                            <TableCell className="text-xs tabular-nums">
                              {formatCairoDate(row.paymentDate, locale)}
                            </TableCell>
                            <TableCell className="font-medium">
                              {row.tenantName}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {row.propertyName} — {row.unitNumber}
                            </TableCell>
                            <TableCell className="text-xs">
                              {tLeases(`paymentMethods.${row.paymentMethod}`)}
                            </TableCell>
                            <TableCell className="text-end text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatEgp(row.amount, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs tabular-nums">
                              {formatEgp(row.allocatedAmount, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs text-amber-700 tabular-nums dark:text-amber-400">
                              {formatEgp(row.unallocatedAmount, locale)}
                            </TableCell>
                            <TableCell className="text-end">
                              <Button
                                render={
                                  <Link
                                    href={`/payments/${row.paymentId}/receipt`}
                                  />
                                }
                                nativeButton={false}
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs"
                              >
                                {tPay('viewReceipt')}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null
      ) : null}

      {/* ================================================================= */}
      {/* TAB 2 & 3: Outstanding Balances / Overdue Rent Reports            */}
      {/* ================================================================= */}
      {activeTab === FinancialReportType.OUTSTANDING_BALANCES ||
      activeTab === FinancialReportType.OVERDUE_RENT ? (
        (() => {
          const isOverdue = activeTab === FinancialReportType.OVERDUE_RENT;
          const isLoading = isOverdue
            ? overdueQuery.isLoading
            : outstandingQuery.isLoading;
          const rows = isOverdue
            ? (overdueQuery.data?.rows ?? [])
            : (outstandingQuery.data?.rows ?? []);

          if (isLoading) {
            return <Skeleton className="h-80 w-full rounded-xl" />;
          }

          return (
            <div className="space-y-4">
              {isOverdue && overdueQuery.data ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <SummaryKpi
                    label={tDash('overdueRent')}
                    value={formatEgp(
                      overdueQuery.data.summary.totalOverdueAmount,
                      locale,
                    )}
                    tone="danger"
                  />
                  <SummaryKpi
                    label={tRep('metrics.schedulesCount')}
                    value={String(
                      overdueQuery.data.summary.overdueSchedulesCount,
                    )}
                  />
                  <SummaryKpi
                    label={tRep('metrics.tenantsInArrears')}
                    value={String(
                      overdueQuery.data.summary.tenantsInArrearsCount,
                    )}
                  />
                  <SummaryKpi
                    label={tRep('metrics.oldestArrears')}
                    value={tRep('metrics.daysCount', {
                      days: overdueQuery.data.summary.oldestDaysOverdue,
                    })}
                    tone={
                      overdueQuery.data.summary.oldestDaysOverdue > 0
                        ? 'danger'
                        : 'neutral'
                    }
                  />
                </div>
              ) : !isOverdue && outstandingQuery.data ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <SummaryKpi
                    label={tDash('outstandingRent')}
                    value={formatEgp(
                      outstandingQuery.data.summary.totalOutstanding,
                      locale,
                    )}
                    tone="warning"
                  />
                  <SummaryKpi
                    label={tDash('overdueRent')}
                    value={formatEgp(
                      outstandingQuery.data.summary.overdueOutstanding,
                      locale,
                    )}
                    tone="danger"
                  />
                  <SummaryKpi
                    label={tRep('metrics.schedulesCount')}
                    value={String(
                      outstandingQuery.data.summary.schedulesCount,
                    )}
                  />
                  <SummaryKpi
                    label={tRep('metrics.tenantsAffected')}
                    value={String(
                      outstandingQuery.data.summary.tenantsAffectedCount,
                    )}
                  />
                </div>
              ) : null}

              <Card className="overflow-hidden">
                <CardContent className="p-0">
                  {rows.length === 0 ? (
                    <EmptyReportNotice text={tRep('emptyState')} />
                  ) : (
                    <div className="table-scrollbar overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{tSched('dueDate')}</TableHead>
                            <TableHead>{tLeases('tenant')}</TableHead>
                            <TableHead>{tPay('propertyUnit')}</TableHead>
                            <TableHead>{tSched('status')}</TableHead>
                            <TableHead className="text-end">
                              {tSched('amountDue')}
                            </TableHead>
                            <TableHead className="text-end">
                              {tSched('allocatedAmount')}
                            </TableHead>
                            <TableHead className="text-end">
                              {tSched('outstandingAmount')}
                            </TableHead>
                            <TableHead className="text-end">
                              {tRep('columns.daysOverdue')}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rows.map((row) => (
                            <TableRow key={row.scheduleId}>
                              <TableCell className="text-xs tabular-nums">
                                {formatCairoDate(row.dueDate, locale)}
                              </TableCell>
                              <TableCell>
                                <Link
                                  href={`/leases/${row.leaseId}`}
                                  className="font-semibold text-foreground hover:text-brand"
                                >
                                  {row.tenantName}
                                </Link>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                  <span dir="ltr" className="inline-block">
                                    {row.tenantPhone}
                                  </span>
                                </p>
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {row.propertyName} — {row.unitNumber}
                              </TableCell>
                              <TableCell>
                                <RentScheduleStatusBadge
                                  status={row.status}
                                  isOverdueRemainder={row.isOverdueRemainder}
                                />
                              </TableCell>
                              <TableCell className="text-end text-xs tabular-nums">
                                {formatEgp(row.amountDue, locale)}
                              </TableCell>
                              <TableCell className="text-end text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
                                {formatEgp(row.allocatedAmount, locale)}
                              </TableCell>
                              <TableCell className="text-end text-xs font-bold text-red-600 tabular-nums dark:text-red-400">
                                {formatEgp(row.outstandingAmount, locale)}
                              </TableCell>
                              <TableCell className="text-end text-xs tabular-nums">
                                {row.daysOverdue > 0 ? (
                                  <Badge variant="destructive" className="tabular-nums">
                                    {tRep('metrics.daysCount', {
                                      days: row.daysOverdue,
                                    })}
                                  </Badge>
                                ) : (
                                  '—'
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        })()
      ) : null}

      {/* ================================================================= */}
      {/* TAB 4: Expenses Report                                            */}
      {/* ================================================================= */}
      {activeTab === FinancialReportType.EXPENSES ? (
        expensesQuery.isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : expensesQuery.data ? (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
                <SummaryKpi
                  label={tDash('totalExpenses')}
                  value={formatEgp(
                    expensesQuery.data.summary.totalExpenses,
                    locale,
                  )}
                  tone="danger"
                />
                <SummaryKpi
                  label={tRep('metrics.expensesCount')}
                  value={String(expensesQuery.data.summary.expensesCount)}
                />
              </div>

              <Card className="lg:col-span-8">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    {tRep('metrics.categoryBreakdown')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {expensesQuery.data.summary.categoryBreakdown.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {tRep('emptyState')}
                    </p>
                  ) : (
                    expensesQuery.data.summary.categoryBreakdown.map((item) => (
                      <div key={item.category} className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs tabular-nums">
                          <span className="font-medium text-foreground">
                            {tExp(`categories.${item.category}`)} ({item.count})
                          </span>
                          <span className="font-semibold text-foreground">
                            {formatEgp(item.totalAmount, locale)}{' '}
                            <span className="text-muted-foreground">
                              ({item.sharePercent}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-rose-500"
                            style={{ width: `${item.sharePercent}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {expensesQuery.data.rows.length === 0 ? (
                  <EmptyReportNotice text={tRep('emptyState')} />
                ) : (
                  <div className="table-scrollbar overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{tExp('expenseDate')}</TableHead>
                          <TableHead>{tExp('property')}</TableHead>
                          <TableHead>{tExp('category')}</TableHead>
                          <TableHead>{tExp('vendor')}</TableHead>
                          <TableHead>{tExp('description')}</TableHead>
                          <TableHead>{tExp('paymentMethod')}</TableHead>
                          <TableHead className="text-end">
                            {tExp('amount')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {expensesQuery.data.rows.map((row) => (
                          <TableRow key={row.expenseId}>
                            <TableCell className="text-xs tabular-nums">
                              {formatCairoDate(row.expenseDate, locale)}
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {row.propertyName}
                              {row.unitNumber ? ` — ${row.unitNumber}` : ''}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[11px]">
                                {tExp(`categories.${row.category}`)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {row.vendor || '—'}
                            </TableCell>
                            <TableCell className="max-w-xs truncate text-xs">
                              {row.description}
                            </TableCell>
                            <TableCell className="text-xs">
                              {tLeases(`paymentMethods.${row.paymentMethod}`)}
                            </TableCell>
                            <TableCell className="text-end text-xs font-bold text-rose-600 tabular-nums dark:text-rose-400">
                              {formatEgp(row.amount, locale)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null
      ) : null}

      {/* ================================================================= */}
      {/* TAB 5: Property Profitability Report                              */}
      {/* ================================================================= */}
      {activeTab === FinancialReportType.PROPERTY_PROFITABILITY ? (
        profitabilityQuery.isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : profitabilityQuery.data ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryKpi
                label={tDash('expectedRent')}
                value={formatEgp(
                  profitabilityQuery.data.summary.totalExpectedRent,
                  locale,
                )}
              />
              <SummaryKpi
                label={tDash('collectedRent')}
                value={formatEgp(
                  profitabilityQuery.data.summary.totalCollectedRent,
                  locale,
                )}
                tone="positive"
              />
              <SummaryKpi
                label={tDash('totalExpenses')}
                value={formatEgp(
                  profitabilityQuery.data.summary.totalExpenses,
                  locale,
                )}
                tone="danger"
              />
              <SummaryKpi
                label={tDash('netCashFlow')}
                value={formatEgp(
                  profitabilityQuery.data.summary.totalNetCashFlow,
                  locale,
                )}
                tone={
                  Number(profitabilityQuery.data.summary.totalNetCashFlow) >= 0
                    ? 'positive'
                    : 'danger'
                }
                subtext={`${tRep('metrics.avgCollectionRate')}: ${profitabilityQuery.data.summary.averageCollectionRate}%`}
              />
            </div>

            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {profitabilityQuery.data.rows.length === 0 ? (
                  <EmptyReportNotice text={tRep('emptyState')} />
                ) : (
                  <div className="table-scrollbar overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{tProp('name')}</TableHead>
                          <TableHead>{tProp('unitsSummary')}</TableHead>
                          <TableHead className="text-end">
                            {tDash('expectedRent')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tDash('collectedRent')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tDash('outstandingRent')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tDash('totalExpenses')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tDash('netCashFlow')}
                          </TableHead>
                          <TableHead className="text-end">
                            {tDash('collectionRate')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {profitabilityQuery.data.rows.map((row) => (
                          <TableRow key={row.propertyId}>
                            <TableCell>
                              <Link
                                href={`/properties/${row.propertyId}`}
                                className="font-semibold text-foreground hover:text-brand"
                              >
                                {row.propertyName}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {row.city}
                              </p>
                            </TableCell>
                            <TableCell className="text-xs tabular-nums">
                              {row.occupiedUnits}/{row.totalUnits} (
                              {row.occupancyRate}%)
                            </TableCell>
                            <TableCell className="text-end text-xs tabular-nums">
                              {formatEgp(row.expectedRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatEgp(row.collectedRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs text-amber-700 tabular-nums dark:text-amber-400">
                              {formatEgp(row.outstandingRent, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs text-rose-600 tabular-nums dark:text-rose-400">
                              {formatEgp(row.expenses, locale)}
                            </TableCell>
                            <TableCell
                              className={cn(
                                'text-end text-xs font-bold tabular-nums',
                                Number(row.netCashFlow) >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-destructive',
                              )}
                            >
                              {formatEgp(row.netCashFlow, locale)}
                            </TableCell>
                            <TableCell className="text-end text-xs font-semibold tabular-nums">
                              {row.collectionRate}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null
      ) : null}

      {/* ================================================================= */}
      {/* TAB 6: Monthly Cash Flow Report                                   */}
      {/* ================================================================= */}
      {activeTab === FinancialReportType.MONTHLY_CASH_FLOW ? (
        cashFlowQuery.isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : cashFlowQuery.data ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryKpi
                label={tDash('expectedRent')}
                value={formatEgp(
                  cashFlowQuery.data.summary.totalExpectedRent,
                  locale,
                )}
              />
              <SummaryKpi
                label={tDash('collectedRent')}
                value={formatEgp(
                  cashFlowQuery.data.summary.totalCollectedRent,
                  locale,
                )}
                tone="positive"
              />
              <SummaryKpi
                label={tDash('totalExpenses')}
                value={formatEgp(
                  cashFlowQuery.data.summary.totalExpenses,
                  locale,
                )}
                tone="danger"
              />
              <SummaryKpi
                label={tDash('netCashFlow')}
                value={formatEgp(
                  cashFlowQuery.data.summary.totalNetCashFlow,
                  locale,
                )}
                tone={
                  Number(cashFlowQuery.data.summary.totalNetCashFlow) >= 0
                    ? 'positive'
                    : 'danger'
                }
                subtext={`${tRep('metrics.monthsCount')}: ${cashFlowQuery.data.summary.monthsCount}`}
              />
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 font-display text-base font-semibold">
                  <CalendarRange className="h-4 w-4 text-brand" />
                  <span>{tRep('tabs.monthlyCashFlow')}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MonthlyIncomeExpensesChart
                  series={cashFlowQuery.data.rows}
                  locale={locale}
                  height={260}
                />
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardContent className="p-0">
                <div className="table-scrollbar overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tRep('columns.month')}</TableHead>
                        <TableHead className="text-end">
                          {tDash('expectedRent')}
                        </TableHead>
                        <TableHead className="text-end">
                          {tDash('collectedRent')}
                        </TableHead>
                        <TableHead className="text-end">
                          {tDash('totalExpenses')}
                        </TableHead>
                        <TableHead className="text-end">
                          {tDash('netCashFlow')}
                        </TableHead>
                        <TableHead className="text-end">
                          {tDash('collectionRate')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cashFlowQuery.data.rows.map((row) => (
                        <TableRow key={row.month}>
                          <TableCell className="font-semibold tabular-nums">
                            {formatYearMonthLabel(row.month, locale)}
                          </TableCell>
                          <TableCell className="text-end text-xs tabular-nums">
                            {formatEgp(row.expectedRent, locale)}
                          </TableCell>
                          <TableCell className="text-end text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                            {formatEgp(row.collectedRent, locale)}
                          </TableCell>
                          <TableCell className="text-end text-xs text-rose-600 tabular-nums dark:text-rose-400">
                            {formatEgp(row.expenses, locale)}
                          </TableCell>
                          <TableCell
                            className={cn(
                              'text-end text-xs font-bold tabular-nums',
                              Number(row.netCashFlow) >= 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-destructive',
                            )}
                          >
                            {formatEgp(row.netCashFlow, locale)}
                          </TableCell>
                          <TableCell className="text-end text-xs font-semibold tabular-nums">
                            {row.collectionRate}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null
      ) : null}
    </div>
  );
}

function SummaryKpi({
  label,
  value,
  subtext,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  subtext?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
}) {
  return (
    <Card className="glass-panel-interactive">
      <CardHeader className="pb-1.5">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-0.5">
        <p
          className={cn(
            'font-display text-xl font-bold tabular-nums',
            tone === 'positive' && 'text-emerald-700 dark:text-emerald-400',
            tone === 'warning' && 'text-amber-700 dark:text-amber-400',
            tone === 'danger' && 'text-red-600 dark:text-red-400',
            tone === 'neutral' && 'text-foreground',
          )}
        >
          {value}
        </p>
        {subtext ? (
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {subtext}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function EmptyReportNotice({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
