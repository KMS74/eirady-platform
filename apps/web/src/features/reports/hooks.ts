'use client';

import type {
  DashboardSummaryDto,
  ExpenseCategory,
  ExpensesReportDto,
  FinancialReportType,
  MonthlyCashFlowReportDto,
  OutstandingBalancesReportDto,
  OverdueRentReportDto,
  PaymentMethod,
  PropertyProfitabilityReportDto,
  RentCollectionReportDto,
  RentScheduleStatus,
  ReportExportFormat,
  SupportedLocale,
} from '@eirady/shared';
import { useQuery } from '@tanstack/react-query';
import { ApiClientError, apiFetch } from '@/lib/api/client';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export type DatePresetKey =
  | 'currentMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'yearToDate'
  | 'custom';

function toLocalIso(year: number, month1Based: number, day: number): string {
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function lastDayOfMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function getCairoTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getDateRangeForPreset(
  preset: Exclude<DatePresetKey, 'custom'>,
): { fromDate: string; toDate: string } {
  const todayIso = getCairoTodayIso();
  const year = Number(todayIso.slice(0, 4));
  const month = Number(todayIso.slice(5, 7));

  if (preset === 'currentMonth') {
    return {
      fromDate: toLocalIso(year, month, 1),
      toDate: toLocalIso(year, month, lastDayOfMonth(year, month)),
    };
  }

  if (preset === 'lastMonth') {
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    return {
      fromDate: toLocalIso(prevYear, prevMonth, 1),
      toDate: toLocalIso(
        prevYear,
        prevMonth,
        lastDayOfMonth(prevYear, prevMonth),
      ),
    };
  }

  if (preset === 'thisQuarter') {
    const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const qEndMonth = qStartMonth + 2;
    return {
      fromDate: toLocalIso(year, qStartMonth, 1),
      toDate: toLocalIso(year, qEndMonth, lastDayOfMonth(year, qEndMonth)),
    };
  }

  // yearToDate
  return {
    fromDate: toLocalIso(year, 1, 1),
    toDate: todayIso,
  };
}

export interface DashboardQueryFilters {
  fromDate?: string;
  toDate?: string;
  propertyId?: string;
  chartMonths?: number;
}

export interface FinancialReportFilters {
  fromDate?: string;
  toDate?: string;
  asOfDate?: string;
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  status?: RentScheduleStatus;
  paymentMethod?: PaymentMethod;
  category?: ExpenseCategory;
}

function buildSearchParams(
  filters: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useDashboardSummary(filters: DashboardQueryFilters) {
  return useQuery({
    queryKey: ['dashboard-summary', filters],
    queryFn: () =>
      apiFetch<DashboardSummaryDto>(
        `/dashboard/summary${buildSearchParams({
          fromDate: filters.fromDate,
          toDate: filters.toDate,
          propertyId: filters.propertyId,
          chartMonths: filters.chartMonths,
        })}`,
      ),
  });
}

export function useRentCollectionReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'rent-collection', filters],
    enabled,
    queryFn: () =>
      apiFetch<RentCollectionReportDto>(
        `/reports/rent-collection${buildSearchParams({ ...filters })}`,
      ),
  });
}

export function useOutstandingBalancesReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'outstanding-balances', filters],
    enabled,
    queryFn: () =>
      apiFetch<OutstandingBalancesReportDto>(
        `/reports/outstanding-balances${buildSearchParams({ ...filters })}`,
      ),
  });
}

export function useOverdueRentReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'overdue-rent', filters],
    enabled,
    queryFn: () =>
      apiFetch<OverdueRentReportDto>(
        `/reports/overdue-rent${buildSearchParams({ ...filters })}`,
      ),
  });
}

export function useExpensesReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'expenses', filters],
    enabled,
    queryFn: () =>
      apiFetch<ExpensesReportDto>(
        `/reports/expenses${buildSearchParams({ ...filters })}`,
      ),
  });
}

export function usePropertyProfitabilityReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'property-profitability', filters],
    enabled,
    queryFn: () =>
      apiFetch<PropertyProfitabilityReportDto>(
        `/reports/property-profitability${buildSearchParams({ ...filters })}`,
      ),
  });
}

export function useMonthlyCashFlowReport(
  filters: FinancialReportFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ['report', 'monthly-cash-flow', filters],
    enabled,
    queryFn: () =>
      apiFetch<MonthlyCashFlowReportDto>(
        `/reports/monthly-cash-flow${buildSearchParams({ ...filters })}`,
      ),
  });
}

export async function downloadReportExport(input: {
  reportType: FinancialReportType;
  format: ReportExportFormat;
  locale: SupportedLocale;
  filters: FinancialReportFilters;
}): Promise<void> {
  const qs = buildSearchParams({
    ...input.filters,
    format: input.format,
    locale: input.locale,
  });

  const response = await fetch(
    `${API_BASE_URL}/reports/${input.reportType}/export${qs}`,
    {
      method: 'GET',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    let message = `Export failed (${response.status})`;
    let parsed:
      | {
          message?: string;
          code?: string;
          entitlement?: import('@eirady/shared').ApiErrorEntitlementMeta;
        }
      | undefined;
    try {
      parsed = (await response.json()) as typeof parsed;
      if (parsed?.message) {
        message = parsed.message;
      }
    } catch {
      // keep fallback message
    }
    if (response.status === 402) {
      const { openUpgradeDialog } = await import('@/lib/billing/upgrade-events');
      openUpgradeDialog({
        code: parsed?.code,
        message,
        entitlement: parsed?.entitlement,
      });
    }
    throw new ApiClientError(
      message,
      response.status,
      undefined,
      parsed?.code,
      parsed?.entitlement,
    );
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename =
    match?.[1] ?? `eirady-${input.reportType}.${input.format}`;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
