import { BadRequestException, Injectable } from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  ExpenseCategory,
  FinancialReportType,
  PaymentMethod,
  PropertyType,
  RentScheduleStatus,
  ReportExportFormat,
  UnitOccupancyStatus,
  type DashboardQueueScheduleDto,
  type DashboardRecentPaymentDto,
  type DashboardSummaryDto,
  type ExpenseReportRowDto,
  type ExpensesReportDto,
  type LeaseStatus,
  type MonthlyCashFlowReportDto,
  type OutstandingBalanceRowDto,
  type OutstandingBalancesReportDto,
  type OverdueRentReportDto,
  type PropertyFinancialRowDto,
  type PropertyProfitabilityReportDto,
  type RentCollectionReportDto,
  type RentCollectionReportRowDto,
  type SupportedLocale,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '@/common/utils/date.utils.js';
import { ZERO_DECIMAL, toMoneyString } from '@/common/utils/decimal.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { deriveRentScheduleFinancialState } from '@/modules/rent-schedules/domain/rent-schedule-engine.js';
import { deriveUnitOccupancy } from '@/modules/units/domain/unit-occupancy.js';
import {
  buildExpenseCategoryBreakdown,
  buildMonthlyCashFlowSeries,
  computeRatePercent,
  diffCalendarDays,
  getMonthDateBounds,
  summarizePeriodFinancials,
  type LedgerExpenseInput,
  type LedgerPaymentInput,
  type LedgerScheduleInput,
} from './domain/financial-reporting-engine.js';
import {
  generateStyledXlsxBuffer,
  generateUtf8BomCsv,
  type ExportColumnDef,
} from './domain/report-exporter.js';
import type {
  DashboardSummaryQueryDto,
  ExportReportQueryDto,
  ReportFilterQueryDto,
} from './dto/reports-query.dto.js';

const PAYMENT_METHOD_LABELS_AR: Record<PaymentMethod, string> = {
  CASH: 'نقدي',
  INSTAPAY: 'إنستاباي',
  BANK_TRANSFER: 'تحويل بنكي',
  OTHER: 'أخرى',
};

const PAYMENT_METHOD_LABELS_EN: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  INSTAPAY: 'InstaPay',
  BANK_TRANSFER: 'Bank Transfer',
  OTHER: 'Other',
};

const EXPENSE_CATEGORY_LABELS_AR: Record<ExpenseCategory, string> = {
  MAINTENANCE: 'صيانة دورية',
  REPAIRS: 'إصلاحات وترميم',
  UTILITIES: 'مرافق',
  CLEANING: 'نظافة وحراسة',
  PROPERTY_FEES: 'رسوم عقارية',
  TAXES_AND_GOV_FEES: 'ضرائب ورسوم حكومية',
  OTHER: 'أخرى',
};

const EXPENSE_CATEGORY_LABELS_EN: Record<ExpenseCategory, string> = {
  MAINTENANCE: 'Maintenance',
  REPAIRS: 'Repairs',
  UTILITIES: 'Utilities',
  CLEANING: 'Cleaning',
  PROPERTY_FEES: 'Property Fees',
  TAXES_AND_GOV_FEES: 'Taxes & Gov Fees',
  OTHER: 'Other',
};

const SCHEDULE_STATUS_LABELS_AR: Record<RentScheduleStatus, string> = {
  UPCOMING: 'قادم',
  DUE: 'مستحق اليوم',
  PARTIALLY_PAID: 'مدفوع جزئياً',
  PAID: 'مدفوع بالكامل',
  OVERDUE: 'متأخر',
  VOIDED: 'ملغى',
};

const SCHEDULE_STATUS_LABELS_EN: Record<RentScheduleStatus, string> = {
  UPCOMING: 'Upcoming',
  DUE: 'Due Today',
  PARTIALLY_PAID: 'Partially Paid',
  PAID: 'Paid',
  OVERDUE: 'Overdue',
  VOIDED: 'Voided',
};

function addDaysIso(isoDate: string, days: number): string {
  const base = parseIsoDateToUtcMidnight(isoDate);
  const shifted = new Date(base.getTime() + days * 86_400_000);
  return toIsoDateString(shifted);
}

function resolveDefaultCurrentMonthBounds(todayIso: string): {
  fromDate: string;
  toDate: string;
} {
  const year = Number(todayIso.slice(0, 4));
  const month = Number(todayIso.slice(5, 7));
  return getMonthDateBounds(year, month);
}

function resolveChartWindow(
  fromDate: string,
  toDate: string,
  minMonths: number,
): { chartFromDate: string; chartToDate: string } {
  const toYear = Number(toDate.slice(0, 4));
  const toMonth = Number(toDate.slice(5, 7));
  const totalIndex = toYear * 12 + (toMonth - 1) - (minMonths - 1);
  const startYear = Math.floor(totalIndex / 12);
  const startMonth = (totalIndex % 12) + 1;
  const minWindowStart = `${startYear}-${String(startMonth).padStart(2, '0')}-01`;
  const chartFromDate = minWindowStart < fromDate ? minWindowStart : fromDate;
  const chartToDate = getMonthDateBounds(toYear, toMonth).toDate;
  return { chartFromDate, chartToDate };
}

function assertValidDateRange(fromDate: string, toDate: string): void {
  if (toDate < fromDate) {
    throw new BadRequestException('toDate must be on or after fromDate');
  }
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOwnerTodayIso(ownerId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { timezone: true },
    });
    return getTodayIsoInTimezone(user?.timezone ?? DEFAULT_TIMEZONE);
  }

  private resolvePeriodBounds(
    todayIso: string,
    fromDate?: string,
    toDate?: string,
  ): { fromDate: string; toDate: string } {
    const defaults = resolveDefaultCurrentMonthBounds(todayIso);
    const resolvedFrom = fromDate ?? defaults.fromDate;
    const resolvedTo = toDate ?? defaults.toDate;
    assertValidDateRange(resolvedFrom, resolvedTo);
    return { fromDate: resolvedFrom, toDate: resolvedTo };
  }

  // =========================================================================
  // 1. Financial-First Dashboard Summary
  // =========================================================================
  async getDashboardSummary(
    ownerId: string,
    query: DashboardSummaryQueryDto,
  ): Promise<DashboardSummaryDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const { fromDate, toDate } = this.resolvePeriodBounds(
      todayIso,
      query.fromDate,
      query.toDate,
    );
    const { chartFromDate, chartToDate } = resolveChartWindow(
      fromDate,
      toDate,
      query.chartMonths ?? 6,
    );
    const upcomingLimitIso = addDaysIso(todayIso, 30);
    // Bound schedule scan to the furthest date needed by KPIs, chart, or 30d upcoming queue (H2)
    const maxScheduleHorizonIso = [toDate, chartToDate, upcomingLimitIso].reduce(
      (max, curr) => (curr > max ? curr : max),
    );

    const [
      properties,
      schedules,
      payments,
      expenses,
      recentPaymentsRaw,
      maintenanceBuckets,
    ] = await Promise.all([
        this.prisma.property.findMany({
          where: {
            ownerId,
            status: 'ACTIVE',
            ...(query.propertyId ? { id: query.propertyId } : {}),
          },
          orderBy: { name: 'asc' },
          include: {
            units: {
              where: { administrativeStatus: { not: 'ARCHIVED' } },
              include: {
                leases: {
                  where: { status: 'ACTIVE' },
                  include: { tenant: { select: { fullName: true } } },
                },
              },
            },
          },
        }),
        this.prisma.rentSchedule.findMany({
          where: {
            ownerId,
            isVoided: false,
            dueDate: {
              lte: parseIsoDateToUtcMidnight(maxScheduleHorizonIso),
            },
            ...(query.propertyId
              ? { lease: { propertyId: query.propertyId } }
              : {}),
          },
          include: {
            tenant: { select: { id: true, fullName: true, phone: true } },
            lease: {
              select: {
                propertyId: true,
                property: { select: { id: true, name: true } },
              },
            },
            unit: { select: { id: true, unitNumber: true } },
            allocations: {
              where: {
                isReversed: false,
                payment: { status: 'POSTED' },
              },
              select: { amount: true },
            },
          },
          orderBy: [{ dueDate: 'asc' }, { periodStart: 'asc' }],
        }),
        this.prisma.payment.findMany({
          where: {
            ownerId,
            status: 'POSTED',
            paymentDate: {
              gte: parseIsoDateToUtcMidnight(chartFromDate),
              lte: parseIsoDateToUtcMidnight(chartToDate),
            },
            ...(query.propertyId
              ? { lease: { propertyId: query.propertyId } }
              : {}),
          },
          select: {
            id: true,
            paymentDate: true,
            amount: true,
            status: true,
            lease: { select: { propertyId: true } },
          },
        }),
        this.prisma.expense.findMany({
          where: {
            ownerId,
            status: 'POSTED',
            expenseDate: {
              gte: parseIsoDateToUtcMidnight(chartFromDate),
              lte: parseIsoDateToUtcMidnight(chartToDate),
            },
            ...(query.propertyId ? { propertyId: query.propertyId } : {}),
          },
          select: {
            id: true,
            propertyId: true,
            expenseDate: true,
            amount: true,
            category: true,
            status: true,
          },
        }),
        this.prisma.payment.findMany({
          where: {
            ownerId,
            status: 'POSTED',
            ...(query.propertyId
              ? { lease: { propertyId: query.propertyId } }
              : {}),
          },
          orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
          take: 6,
          include: {
            tenant: { select: { fullName: true } },
            lease: {
              select: {
                property: { select: { name: true } },
                unit: { select: { unitNumber: true } },
              },
            },
            allocations: {
              where: { isReversed: false },
              select: { amount: true },
            },
          },
        }),
        this.prisma.maintenanceRequest.groupBy({
          by: ['status', 'priority'],
          where: {
            ownerId,
            ...(query.propertyId ? { propertyId: query.propertyId } : {}),
            status: { in: ['OPEN', 'IN_PROGRESS'] },
          },
          _count: { _all: true },
        }),
      ]);

    // Compute portfolio counts strictly from lease-derived occupancy
    let totalUnits = 0;
    let occupiedUnits = 0;
    const propertyOccupancyMap = new Map<
      string,
      { totalUnits: number; occupiedUnits: number }
    >();

    for (const prop of properties) {
      let propOccupied = 0;
      for (const unit of prop.units) {
        const occ = deriveUnitOccupancy(
          unit.leases.map((l) => ({
            ...l,
            status: l.status as LeaseStatus,
          })),
          todayIso,
        );
        if (occ.occupancyStatus === UnitOccupancyStatus.OCCUPIED) {
          propOccupied += 1;
        }
      }
      totalUnits += prop.units.length;
      occupiedUnits += propOccupied;
      propertyOccupancyMap.set(prop.id, {
        totalUnits: prop.units.length,
        occupiedUnits: propOccupied,
      });
    }
    const vacantUnits = totalUnits - occupiedUnits;
    const occupancyRate = computeRatePercent(occupiedUnits, totalUnits);

    // Transform schedules into pure engine inputs & build actionable queues
    const scheduleInputs: (LedgerScheduleInput & { propertyId: string })[] = [];
    const overdueQueue: DashboardQueueScheduleDto[] = [];
    const upcomingObligations: DashboardQueueScheduleDto[] = [];

    for (const s of schedules) {
      const dueDateIso = toIsoDateString(s.dueDate);
      const periodStartIso = toIsoDateString(s.periodStart);
      const periodEndIso = toIsoDateString(s.periodEnd);
      const validAllocated = s.allocations.reduce(
        (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
        ZERO_DECIMAL,
      );

      scheduleInputs.push({
        propertyId: s.lease.propertyId,
        dueDateIso,
        amountDue: s.amountDue.toFixed(2),
        validAllocated,
        isVoided: s.isVoided,
      });

      const derived = deriveRentScheduleFinancialState({
        amountDue: s.amountDue,
        validAllocatedAmount: validAllocated,
        dueDateIso,
        todayIso,
        isVoided: s.isVoided,
      });

      const outstandingDec = new Decimal(derived.outstandingAmount);
      if (outstandingDec.gt(ZERO_DECIMAL)) {
        const daysDiff = diffCalendarDays(dueDateIso, todayIso);
        const queueItem: DashboardQueueScheduleDto = {
          id: s.id,
          leaseId: s.leaseId,
          tenantId: s.tenant.id,
          tenantName: s.tenant.fullName,
          tenantPhone: s.tenant.phone,
          propertyId: s.lease.property.id,
          propertyName: s.lease.property.name,
          unitId: s.unit.id,
          unitNumber: s.unit.unitNumber,
          periodStart: periodStartIso,
          periodEnd: periodEndIso,
          dueDate: dueDateIso,
          amountDue: s.amountDue.toFixed(2),
          allocatedAmount: derived.allocatedAmount,
          outstandingAmount: derived.outstandingAmount,
          status: derived.status,
          isOverdueRemainder: derived.isOverdueRemainder,
          daysOverdue: Math.max(0, daysDiff),
          daysUntilDue: Math.max(0, -daysDiff),
        };

        if (dueDateIso < todayIso) {
          overdueQueue.push(queueItem);
        } else if (dueDateIso >= todayIso && dueDateIso <= upcomingLimitIso) {
          upcomingObligations.push(queueItem);
        }
      }
    }

    const paymentInputs: (LedgerPaymentInput & { propertyId: string })[] =
      payments.map((p) => ({
        propertyId: p.lease.propertyId,
        paymentDateIso: toIsoDateString(p.paymentDate),
        amount: p.amount.toFixed(2),
        isReversed: p.status !== 'POSTED',
      }));

    const expenseInputs: (LedgerExpenseInput & { propertyId: string })[] =
      expenses.map((e) => ({
        propertyId: e.propertyId,
        expenseDateIso: toIsoDateString(e.expenseDate),
        amount: e.amount.toFixed(2),
        category: e.category as ExpenseCategory,
        isReversed: e.status !== 'POSTED',
      }));

    const kpiTotals = summarizePeriodFinancials({
      fromDate,
      toDate,
      asOfDate: todayIso,
      schedules: scheduleInputs,
      payments: paymentInputs,
      expenses: expenseInputs,
    });

    const monthlySeries = buildMonthlyCashFlowSeries({
      fromDate: chartFromDate,
      toDate: chartToDate,
      schedules: scheduleInputs,
      payments: paymentInputs,
      expenses: expenseInputs,
    });

    const propertySummaries: PropertyFinancialRowDto[] = properties.map(
      (prop) => {
        const occ = propertyOccupancyMap.get(prop.id) ?? {
          totalUnits: 0,
          occupiedUnits: 0,
        };
        const propTotals = summarizePeriodFinancials({
          fromDate,
          toDate,
          asOfDate: todayIso,
          schedules: scheduleInputs.filter((s) => s.propertyId === prop.id),
          payments: paymentInputs.filter((p) => p.propertyId === prop.id),
          expenses: expenseInputs.filter((e) => e.propertyId === prop.id),
        });

        return {
          propertyId: prop.id,
          propertyName: prop.name,
          propertyType: prop.propertyType as PropertyType,
          city: prop.city,
          district: prop.district,
          totalUnits: occ.totalUnits,
          occupiedUnits: occ.occupiedUnits,
          vacantUnits: occ.totalUnits - occ.occupiedUnits,
          occupancyRate: computeRatePercent(occ.occupiedUnits, occ.totalUnits),
          expectedRent: toMoneyString(propTotals.expectedRent),
          allocatedForPeriod: toMoneyString(propTotals.allocatedForPeriod),
          collectedRent: toMoneyString(propTotals.collectedRent),
          outstandingRent: toMoneyString(propTotals.outstandingRent),
          overdueRent: toMoneyString(propTotals.overdueRent),
          expenses: toMoneyString(propTotals.totalExpenses),
          netCashFlow: toMoneyString(propTotals.netCashFlow),
          collectionRate: propTotals.collectionRate,
        };
      },
    );

    const recentPayments: DashboardRecentPaymentDto[] = recentPaymentsRaw.map(
      (p) => {
        const total = new Decimal(p.amount.toFixed(2));
        const allocated = p.allocations.reduce(
          (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
          ZERO_DECIMAL,
        );
        const unallocated = Decimal.max(ZERO_DECIMAL, total.minus(allocated));
        return {
          id: p.id,
          leaseId: p.leaseId,
          tenantName: p.tenant.fullName,
          propertyName: p.lease.property.name,
          unitNumber: p.lease.unit.unitNumber,
          amount: toMoneyString(total),
          allocatedAmount: toMoneyString(allocated),
          unallocatedAmount: toMoneyString(unallocated),
          paymentDate: toIsoDateString(p.paymentDate),
          paymentMethod: p.paymentMethod as PaymentMethod,
          referenceNumber: p.referenceNumber,
        };
      },
    );

    let maintOpenCount = 0;
    let maintInProgressCount = 0;
    let maintUrgentCount = 0;
    for (const bucket of maintenanceBuckets) {
      const count = bucket._count._all;
      if (bucket.status === 'OPEN') {
        maintOpenCount += count;
      } else if (bucket.status === 'IN_PROGRESS') {
        maintInProgressCount += count;
      }
      if (bucket.priority === 'URGENT') {
        maintUrgentCount += count;
      }
    }

    return {
      dateRange: {
        fromDate,
        toDate,
        asOfDate: todayIso,
      },
      kpis: {
        totalProperties: properties.length,
        totalUnits,
        occupiedUnits,
        vacantUnits,
        occupancyRate,
        expectedRent: toMoneyString(kpiTotals.expectedRent),
        allocatedForPeriod: toMoneyString(kpiTotals.allocatedForPeriod),
        collectedRent: toMoneyString(kpiTotals.collectedRent),
        outstandingRent: toMoneyString(kpiTotals.outstandingRent),
        overdueRent: toMoneyString(kpiTotals.overdueRent),
        totalExpenses: toMoneyString(kpiTotals.totalExpenses),
        netCashFlow: toMoneyString(kpiTotals.netCashFlow),
        collectionRate: kpiTotals.collectionRate,
        currency: DEFAULT_CURRENCY,
      },
      monthlySeries,
      overdueQueue: overdueQueue.slice(0, 8),
      upcomingObligations: upcomingObligations.slice(0, 8),
      recentPayments,
      propertySummaries,
      maintenanceSummary: {
        openCount: maintOpenCount,
        inProgressCount: maintInProgressCount,
        urgentCount: maintUrgentCount,
      },
    };
  }

  // =========================================================================
  // 2. Report 1 — Rent Collection Report
  // =========================================================================
  async getRentCollectionReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<RentCollectionReportDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const { fromDate, toDate } = this.resolvePeriodBounds(
      todayIso,
      query.fromDate,
      query.toDate,
    );

    const leaseFilter =
      query.propertyId || query.unitId
        ? {
            lease: {
              ...(query.propertyId ? { propertyId: query.propertyId } : {}),
              ...(query.unitId ? { unitId: query.unitId } : {}),
            },
          }
        : {};

    const [payments, periodSchedules] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          ownerId,
          status: 'POSTED',
          paymentDate: {
            gte: parseIsoDateToUtcMidnight(fromDate),
            lte: parseIsoDateToUtcMidnight(toDate),
          },
          ...(query.tenantId ? { tenantId: query.tenantId } : {}),
          ...(query.paymentMethod
            ? { paymentMethod: query.paymentMethod }
            : {}),
          ...leaseFilter,
        },
        include: {
          tenant: { select: { id: true, fullName: true } },
          lease: {
            select: {
              property: { select: { id: true, name: true } },
              unit: { select: { id: true, unitNumber: true } },
            },
          },
          allocations: {
            where: { isReversed: false },
            select: { amount: true },
          },
        },
        orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.rentSchedule.findMany({
        where: {
          ownerId,
          isVoided: false,
          dueDate: {
            gte: parseIsoDateToUtcMidnight(fromDate),
            lte: parseIsoDateToUtcMidnight(toDate),
          },
          ...(query.tenantId ? { tenantId: query.tenantId } : {}),
          ...(query.unitId ? { unitId: query.unitId } : {}),
          ...(query.propertyId
            ? { lease: { propertyId: query.propertyId } }
            : {}),
        },
        include: {
          allocations: {
            where: {
              isReversed: false,
              payment: { status: 'POSTED' },
            },
            select: { amount: true },
          },
        },
      }),
    ]);

    let collectedRent = ZERO_DECIMAL;
    let totalAllocated = ZERO_DECIMAL;
    let totalUnallocated = ZERO_DECIMAL;

    const rows: RentCollectionReportRowDto[] = payments.map((p) => {
      const amountDec = new Decimal(p.amount.toFixed(2));
      const allocDec = p.allocations.reduce(
        (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
        ZERO_DECIMAL,
      );
      const unallocDec = Decimal.max(ZERO_DECIMAL, amountDec.minus(allocDec));

      collectedRent = collectedRent.plus(amountDec);
      totalAllocated = totalAllocated.plus(allocDec);
      totalUnallocated = totalUnallocated.plus(unallocDec);

      return {
        paymentId: p.id,
        paymentDate: toIsoDateString(p.paymentDate),
        tenantId: p.tenant.id,
        tenantName: p.tenant.fullName,
        propertyId: p.lease.property.id,
        propertyName: p.lease.property.name,
        unitId: p.lease.unit.id,
        unitNumber: p.lease.unit.unitNumber,
        leaseId: p.leaseId,
        paymentMethod: p.paymentMethod as PaymentMethod,
        referenceNumber: p.referenceNumber,
        amount: toMoneyString(amountDec),
        allocatedAmount: toMoneyString(allocDec),
        unallocatedAmount: toMoneyString(unallocDec),
      };
    });

    let expectedRent = ZERO_DECIMAL;
    let allocatedForPeriodSchedules = ZERO_DECIMAL;
    for (const s of periodSchedules) {
      const due = new Decimal(s.amountDue.toFixed(2));
      const alloc = s.allocations.reduce(
        (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
        ZERO_DECIMAL,
      );
      expectedRent = expectedRent.plus(due);
      allocatedForPeriodSchedules = allocatedForPeriodSchedules.plus(
        Decimal.min(due, alloc),
      );
    }

    return {
      fromDate,
      toDate,
      summary: {
        expectedRent: toMoneyString(expectedRent),
        collectedRent: toMoneyString(collectedRent),
        allocatedAmount: toMoneyString(totalAllocated),
        unallocatedCredit: toMoneyString(totalUnallocated),
        collectionRate: computeRatePercent(
          allocatedForPeriodSchedules,
          expectedRent,
        ),
        paymentsCount: rows.length,
      },
      rows,
    };
  }

  // =========================================================================
  // 3. Report 2 — Outstanding Balances Report
  // =========================================================================
  async getOutstandingBalancesReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<OutstandingBalancesReportDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const asOfDate = query.asOfDate ?? query.toDate ?? todayIso;

    const schedules = await this.prisma.rentSchedule.findMany({
      where: {
        ownerId,
        isVoided: false,
        dueDate: {
          ...(query.fromDate
            ? { gte: parseIsoDateToUtcMidnight(query.fromDate) }
            : {}),
          lte: parseIsoDateToUtcMidnight(asOfDate),
        },
        ...(query.propertyId
          ? { lease: { propertyId: query.propertyId } }
          : {}),
        ...(query.unitId ? { unitId: query.unitId } : {}),
        ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      },
      include: {
        tenant: { select: { id: true, fullName: true, phone: true } },
        lease: {
          select: {
            property: { select: { id: true, name: true } },
          },
        },
        unit: { select: { id: true, unitNumber: true } },
        allocations: {
          where: {
            isReversed: false,
            payment: { status: 'POSTED' },
          },
          select: { amount: true },
        },
      },
      orderBy: [{ dueDate: 'asc' }, { periodStart: 'asc' }],
    });

    let totalAmountDue = ZERO_DECIMAL;
    let totalAllocated = ZERO_DECIMAL;
    let totalOutstanding = ZERO_DECIMAL;
    let overdueOutstanding = ZERO_DECIMAL;
    const tenantIds = new Set<string>();
    const rows: OutstandingBalanceRowDto[] = [];

    for (const s of schedules) {
      const dueDateIso = toIsoDateString(s.dueDate);
      const validAllocated = s.allocations.reduce(
        (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
        ZERO_DECIMAL,
      );
      const derived = deriveRentScheduleFinancialState({
        amountDue: s.amountDue,
        validAllocatedAmount: validAllocated,
        dueDateIso,
        todayIso: asOfDate,
        isVoided: s.isVoided,
      });

      const outDec = new Decimal(derived.outstandingAmount);
      if (outDec.lte(ZERO_DECIMAL)) {
        continue;
      }

      if (query.status && derived.status !== query.status) {
        continue;
      }

      const daysOverdue = Math.max(0, diffCalendarDays(dueDateIso, asOfDate));
      totalAmountDue = totalAmountDue.plus(new Decimal(s.amountDue.toFixed(2)));
      totalAllocated = totalAllocated.plus(
        new Decimal(derived.allocatedAmount),
      );
      totalOutstanding = totalOutstanding.plus(outDec);
      if (dueDateIso < asOfDate) {
        overdueOutstanding = overdueOutstanding.plus(outDec);
      }
      tenantIds.add(s.tenant.id);

      rows.push({
        scheduleId: s.id,
        leaseId: s.leaseId,
        tenantId: s.tenant.id,
        tenantName: s.tenant.fullName,
        tenantPhone: s.tenant.phone,
        propertyId: s.lease.property.id,
        propertyName: s.lease.property.name,
        unitId: s.unit.id,
        unitNumber: s.unit.unitNumber,
        periodStart: toIsoDateString(s.periodStart),
        periodEnd: toIsoDateString(s.periodEnd),
        dueDate: dueDateIso,
        amountDue: s.amountDue.toFixed(2),
        allocatedAmount: derived.allocatedAmount,
        outstandingAmount: derived.outstandingAmount,
        status: derived.status,
        isOverdueRemainder: derived.isOverdueRemainder,
        daysOverdue,
      });
    }

    return {
      asOfDate,
      summary: {
        totalAmountDue: toMoneyString(totalAmountDue),
        totalAllocated: toMoneyString(totalAllocated),
        totalOutstanding: toMoneyString(totalOutstanding),
        overdueOutstanding: toMoneyString(overdueOutstanding),
        schedulesCount: rows.length,
        tenantsAffectedCount: tenantIds.size,
      },
      rows,
    };
  }

  // =========================================================================
  // 4. Report 3 — Overdue Rent Report
  // =========================================================================
  async getOverdueRentReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<OverdueRentReportDto> {
    const outstanding = await this.getOutstandingBalancesReport(ownerId, {
      ...query,
      status: undefined,
    });

    const overdueRows = outstanding.rows.filter(
      (r) =>
        r.status === RentScheduleStatus.OVERDUE ||
        (r.status === RentScheduleStatus.PARTIALLY_PAID &&
          r.isOverdueRemainder),
    );

    const tenantIds = new Set<string>();
    let totalOverdue = ZERO_DECIMAL;
    let oldestDaysOverdue = 0;

    for (const row of overdueRows) {
      totalOverdue = totalOverdue.plus(new Decimal(row.outstandingAmount));
      tenantIds.add(row.tenantId);
      if (row.daysOverdue > oldestDaysOverdue) {
        oldestDaysOverdue = row.daysOverdue;
      }
    }

    return {
      asOfDate: outstanding.asOfDate,
      summary: {
        totalOverdueAmount: toMoneyString(totalOverdue),
        overdueSchedulesCount: overdueRows.length,
        tenantsInArrearsCount: tenantIds.size,
        oldestDaysOverdue,
      },
      rows: overdueRows,
    };
  }

  // =========================================================================
  // 5. Report 4 — Expenses Report
  // =========================================================================
  async getExpensesReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<ExpensesReportDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const { fromDate, toDate } = this.resolvePeriodBounds(
      todayIso,
      query.fromDate,
      query.toDate,
    );

    const expenses = await this.prisma.expense.findMany({
      where: {
        ownerId,
        status: 'POSTED',
        expenseDate: {
          gte: parseIsoDateToUtcMidnight(fromDate),
          lte: parseIsoDateToUtcMidnight(toDate),
        },
        ...(query.propertyId ? { propertyId: query.propertyId } : {}),
        ...(query.unitId ? { unitId: query.unitId } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      },
      include: {
        property: { select: { id: true, name: true } },
        unit: { select: { id: true, unitNumber: true } },
      },
      orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
    });

    let totalExpenses = ZERO_DECIMAL;
    const rows: ExpenseReportRowDto[] = expenses.map((e) => {
      const amt = new Decimal(e.amount.toFixed(2));
      totalExpenses = totalExpenses.plus(amt);
      return {
        expenseId: e.id,
        expenseDate: toIsoDateString(e.expenseDate),
        propertyId: e.property.id,
        propertyName: e.property.name,
        unitId: e.unit?.id ?? null,
        unitNumber: e.unit?.unitNumber ?? null,
        category: e.category as ExpenseCategory,
        vendor: e.vendor,
        description: e.description,
        paymentMethod: e.paymentMethod as PaymentMethod,
        amount: toMoneyString(amt),
      };
    });

    const categoryBreakdown = buildExpenseCategoryBreakdown(
      expenses.map((e) => ({
        expenseDateIso: toIsoDateString(e.expenseDate),
        amount: e.amount.toFixed(2),
        category: e.category as ExpenseCategory,
        isReversed: e.status !== 'POSTED',
      })),
    );

    return {
      fromDate,
      toDate,
      summary: {
        totalExpenses: toMoneyString(totalExpenses),
        expensesCount: rows.length,
        categoryBreakdown,
      },
      rows,
    };
  }

  // =========================================================================
  // 6. Report 5 — Property Profitability Report
  // =========================================================================
  async getPropertyProfitabilityReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<PropertyProfitabilityReportDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const { fromDate, toDate } = this.resolvePeriodBounds(
      todayIso,
      query.fromDate,
      query.toDate,
    );

    const dashboard = await this.getDashboardSummary(ownerId, {
      fromDate,
      toDate,
      propertyId: query.propertyId,
      chartMonths: 3,
    });

    const rows = dashboard.propertySummaries;

    let totalExpected = ZERO_DECIMAL;
    let totalAllocatedForPeriod = ZERO_DECIMAL;
    let totalCollected = ZERO_DECIMAL;
    let totalOutstanding = ZERO_DECIMAL;
    let totalExpenses = ZERO_DECIMAL;

    for (const r of rows) {
      totalExpected = totalExpected.plus(new Decimal(r.expectedRent));
      totalAllocatedForPeriod = totalAllocatedForPeriod.plus(
        new Decimal(r.allocatedForPeriod),
      );
      totalCollected = totalCollected.plus(new Decimal(r.collectedRent));
      totalOutstanding = totalOutstanding.plus(new Decimal(r.outstandingRent));
      totalExpenses = totalExpenses.plus(new Decimal(r.expenses));
    }

    const totalNet = totalCollected.minus(totalExpenses);

    return {
      fromDate,
      toDate,
      summary: {
        totalExpectedRent: toMoneyString(totalExpected),
        totalCollectedRent: toMoneyString(totalCollected),
        totalOutstandingRent: toMoneyString(totalOutstanding),
        totalExpenses: toMoneyString(totalExpenses),
        totalNetCashFlow: toMoneyString(totalNet),
        averageCollectionRate: computeRatePercent(
          totalAllocatedForPeriod,
          totalExpected,
        ),
      },
      rows,
    };
  }

  // =========================================================================
  // 7. Report 6 — Monthly Cash Flow Report
  // =========================================================================
  async getMonthlyCashFlowReport(
    ownerId: string,
    query: ReportFilterQueryDto,
  ): Promise<MonthlyCashFlowReportDto> {
    const todayIso = await this.getOwnerTodayIso(ownerId);
    const currentYear = Number(todayIso.slice(0, 4));
    const defaultFrom = `${currentYear}-01-01`;
    const defaultTo = `${currentYear}-12-31`;
    const fromDate = query.fromDate ?? defaultFrom;
    const toDate = query.toDate ?? defaultTo;
    assertValidDateRange(fromDate, toDate);

    const [schedules, payments, expenses] = await Promise.all([
      this.prisma.rentSchedule.findMany({
        where: {
          ownerId,
          isVoided: false,
          dueDate: {
            gte: parseIsoDateToUtcMidnight(fromDate),
            lte: parseIsoDateToUtcMidnight(toDate),
          },
          ...(query.propertyId
            ? { lease: { propertyId: query.propertyId } }
            : {}),
        },
        include: {
          allocations: {
            where: {
              isReversed: false,
              payment: { status: 'POSTED' },
            },
            select: { amount: true },
          },
        },
      }),
      this.prisma.payment.findMany({
        where: {
          ownerId,
          status: 'POSTED',
          paymentDate: {
            gte: parseIsoDateToUtcMidnight(fromDate),
            lte: parseIsoDateToUtcMidnight(toDate),
          },
          ...(query.propertyId
            ? { lease: { propertyId: query.propertyId } }
            : {}),
        },
        select: { paymentDate: true, amount: true, status: true },
      }),
      this.prisma.expense.findMany({
        where: {
          ownerId,
          status: 'POSTED',
          expenseDate: {
            gte: parseIsoDateToUtcMidnight(fromDate),
            lte: parseIsoDateToUtcMidnight(toDate),
          },
          ...(query.propertyId ? { propertyId: query.propertyId } : {}),
        },
        select: {
          expenseDate: true,
          amount: true,
          category: true,
          status: true,
        },
      }),
    ]);

    const scheduleInputs: LedgerScheduleInput[] = schedules.map((s) => ({
      dueDateIso: toIsoDateString(s.dueDate),
      amountDue: s.amountDue.toFixed(2),
      validAllocated: s.allocations.reduce(
        (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
        ZERO_DECIMAL,
      ),
      isVoided: s.isVoided,
    }));

    const paymentInputs: LedgerPaymentInput[] = payments.map((p) => ({
      paymentDateIso: toIsoDateString(p.paymentDate),
      amount: p.amount.toFixed(2),
      isReversed: p.status !== 'POSTED',
    }));

    const expenseInputs: LedgerExpenseInput[] = expenses.map((e) => ({
      expenseDateIso: toIsoDateString(e.expenseDate),
      amount: e.amount.toFixed(2),
      category: e.category as ExpenseCategory,
      isReversed: e.status !== 'POSTED',
    }));

    const rows = buildMonthlyCashFlowSeries({
      fromDate,
      toDate,
      schedules: scheduleInputs,
      payments: paymentInputs,
      expenses: expenseInputs,
    });

    const totals = summarizePeriodFinancials({
      fromDate,
      toDate,
      asOfDate: toDate,
      schedules: scheduleInputs,
      payments: paymentInputs,
      expenses: expenseInputs,
    });

    return {
      fromDate,
      toDate,
      summary: {
        totalExpectedRent: toMoneyString(totals.expectedRent),
        totalCollectedRent: toMoneyString(totals.collectedRent),
        totalExpenses: toMoneyString(totals.totalExpenses),
        totalNetCashFlow: toMoneyString(totals.netCashFlow),
        averageCollectionRate: totals.collectionRate,
        monthsCount: rows.length,
      },
      rows,
    };
  }

  // =========================================================================
  // 8. Server-Generated CSV (UTF-8 BOM) & Excel (.xlsx) Exports
  // =========================================================================
  async exportReport(
    ownerId: string,
    reportType: FinancialReportType,
    query: ExportReportQueryDto,
  ): Promise<{
    buffer: Buffer;
    contentType: string;
    filename: string;
  }> {
    const format = query.format ?? ReportExportFormat.CSV;
    const locale: SupportedLocale = query.locale ?? 'ar';
    const methodLabels =
      locale === 'ar' ? PAYMENT_METHOD_LABELS_AR : PAYMENT_METHOD_LABELS_EN;
    const categoryLabels =
      locale === 'ar' ? EXPENSE_CATEGORY_LABELS_AR : EXPENSE_CATEGORY_LABELS_EN;
    const statusLabels =
      locale === 'ar' ? SCHEDULE_STATUS_LABELS_AR : SCHEDULE_STATUS_LABELS_EN;

    const finalize = async <TRow>(
      sheetName: string,
      fileSlug: string,
      columns: readonly ExportColumnDef<TRow>[],
      rows: readonly TRow[],
    ) => {
      if (format === ReportExportFormat.XLSX) {
        const buffer = await generateStyledXlsxBuffer({
          sheetName,
          columns,
          rows,
          locale,
        });
        return {
          buffer,
          contentType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          filename: `${fileSlug}.xlsx`,
        };
      }

      const buffer = generateUtf8BomCsv(columns, rows, locale);
      return {
        buffer,
        contentType: 'text/csv; charset=utf-8',
        filename: `${fileSlug}.csv`,
      };
    };

    switch (reportType) {
      case FinancialReportType.RENT_COLLECTION: {
        const report = await this.getRentCollectionReport(ownerId, query);
        const columns: ExportColumnDef<RentCollectionReportRowDto>[] = [
          {
            key: 'paymentDate',
            headerEn: 'Payment Date',
            headerAr: 'تاريخ الدفع',
            width: 14,
            value: (r) => r.paymentDate,
          },
          {
            key: 'tenantName',
            headerEn: 'Tenant',
            headerAr: 'المستأجر',
            width: 24,
            value: (r) => r.tenantName,
          },
          {
            key: 'propertyName',
            headerEn: 'Property',
            headerAr: 'العقار',
            width: 24,
            value: (r) => r.propertyName,
          },
          {
            key: 'unitNumber',
            headerEn: 'Unit',
            headerAr: 'الوحدة',
            width: 12,
            value: (r) => r.unitNumber,
          },
          {
            key: 'paymentMethod',
            headerEn: 'Method',
            headerAr: 'وسيلة الدفع',
            width: 16,
            value: (r) => methodLabels[r.paymentMethod],
          },
          {
            key: 'referenceNumber',
            headerEn: 'Reference No.',
            headerAr: 'رقم المرجع',
            width: 18,
            value: (r) => r.referenceNumber ?? '',
          },
          {
            key: 'amount',
            headerEn: 'Amount (EGP)',
            headerAr: 'المبلغ المستلم (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.amount,
          },
          {
            key: 'allocatedAmount',
            headerEn: 'Allocated (EGP)',
            headerAr: 'المخصص (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.allocatedAmount,
          },
          {
            key: 'unallocatedAmount',
            headerEn: 'Unallocated Credit (EGP)',
            headerAr: 'رصيد مقدم (ج.م)',
            width: 18,
            isCurrency: true,
            value: (r) => r.unallocatedAmount,
          },
        ];
        return finalize(
          locale === 'ar' ? 'تقرير التحصيل' : 'Rent Collection',
          `eirady-rent-collection-${report.fromDate}-to-${report.toDate}`,
          columns,
          report.rows,
        );
      }

      case FinancialReportType.OUTSTANDING_BALANCES:
      case FinancialReportType.OVERDUE_RENT: {
        const isOverdue = reportType === FinancialReportType.OVERDUE_RENT;
        const report = isOverdue
          ? await this.getOverdueRentReport(ownerId, query)
          : await this.getOutstandingBalancesReport(ownerId, query);
        const columns: ExportColumnDef<OutstandingBalanceRowDto>[] = [
          {
            key: 'dueDate',
            headerEn: 'Due Date',
            headerAr: 'تاريخ الاستحقاق',
            width: 14,
            value: (r) => r.dueDate,
          },
          {
            key: 'tenantName',
            headerEn: 'Tenant',
            headerAr: 'المستأجر',
            width: 24,
            value: (r) => r.tenantName,
          },
          {
            key: 'tenantPhone',
            headerEn: 'Phone',
            headerAr: 'الهاتف',
            width: 16,
            value: (r) => r.tenantPhone,
          },
          {
            key: 'propertyName',
            headerEn: 'Property',
            headerAr: 'العقار',
            width: 22,
            value: (r) => r.propertyName,
          },
          {
            key: 'unitNumber',
            headerEn: 'Unit',
            headerAr: 'الوحدة',
            width: 12,
            value: (r) => r.unitNumber,
          },
          {
            key: 'amountDue',
            headerEn: 'Amount Due (EGP)',
            headerAr: 'المستحق (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.amountDue,
          },
          {
            key: 'allocatedAmount',
            headerEn: 'Paid (EGP)',
            headerAr: 'المسدد (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.allocatedAmount,
          },
          {
            key: 'outstandingAmount',
            headerEn: 'Outstanding (EGP)',
            headerAr: 'المتبقي (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.outstandingAmount,
          },
          {
            key: 'status',
            headerEn: 'Status',
            headerAr: 'الحالة',
            width: 16,
            value: (r) => statusLabels[r.status],
          },
          {
            key: 'daysOverdue',
            headerEn: 'Days Overdue',
            headerAr: 'أيام التأخير',
            width: 14,
            value: (r) => r.daysOverdue,
          },
        ];
        return finalize(
          isOverdue
            ? locale === 'ar'
              ? 'الإيجارات المتأخرة'
              : 'Overdue Rent'
            : locale === 'ar'
              ? 'الأرصدة المستحقة'
              : 'Outstanding Balances',
          `eirady-${reportType}-as-of-${report.asOfDate}`,
          columns,
          report.rows,
        );
      }

      case FinancialReportType.EXPENSES: {
        const report = await this.getExpensesReport(ownerId, query);
        const columns: ExportColumnDef<ExpenseReportRowDto>[] = [
          {
            key: 'expenseDate',
            headerEn: 'Date',
            headerAr: 'التاريخ',
            width: 14,
            value: (r) => r.expenseDate,
          },
          {
            key: 'propertyName',
            headerEn: 'Property',
            headerAr: 'العقار',
            width: 24,
            value: (r) => r.propertyName,
          },
          {
            key: 'unitNumber',
            headerEn: 'Unit',
            headerAr: 'الوحدة',
            width: 14,
            value: (r) =>
              r.unitNumber ??
              (locale === 'ar' ? 'العقار بالكامل' : 'Whole Property'),
          },
          {
            key: 'category',
            headerEn: 'Category',
            headerAr: 'التصنيف',
            width: 20,
            value: (r) => categoryLabels[r.category],
          },
          {
            key: 'vendor',
            headerEn: 'Vendor',
            headerAr: 'المورد / الفني',
            width: 20,
            value: (r) => r.vendor ?? '',
          },
          {
            key: 'description',
            headerEn: 'Description',
            headerAr: 'البيان',
            width: 32,
            value: (r) => r.description,
          },
          {
            key: 'paymentMethod',
            headerEn: 'Method',
            headerAr: 'وسيلة الدفع',
            width: 16,
            value: (r) => methodLabels[r.paymentMethod],
          },
          {
            key: 'amount',
            headerEn: 'Amount (EGP)',
            headerAr: 'المبلغ (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.amount,
          },
        ];
        return finalize(
          locale === 'ar' ? 'تقرير المصروفات' : 'Expenses Report',
          `eirady-expenses-${report.fromDate}-to-${report.toDate}`,
          columns,
          report.rows,
        );
      }

      case FinancialReportType.PROPERTY_PROFITABILITY: {
        const report = await this.getPropertyProfitabilityReport(
          ownerId,
          query,
        );
        const columns: ExportColumnDef<PropertyFinancialRowDto>[] = [
          {
            key: 'propertyName',
            headerEn: 'Property',
            headerAr: 'العقار',
            width: 24,
            value: (r) => r.propertyName,
          },
          {
            key: 'city',
            headerEn: 'City',
            headerAr: 'المدينة',
            width: 16,
            value: (r) => r.city,
          },
          {
            key: 'occupancyRate',
            headerEn: 'Occupancy %',
            headerAr: 'نسبة الإشغال',
            width: 14,
            isPercent: true,
            value: (r) => r.occupancyRate,
          },
          {
            key: 'expectedRent',
            headerEn: 'Expected Rent (EGP)',
            headerAr: 'الإيجار المتوقع (ج.م)',
            width: 18,
            isCurrency: true,
            value: (r) => r.expectedRent,
          },
          {
            key: 'collectedRent',
            headerEn: 'Collected Rent (EGP)',
            headerAr: 'الإيجار المحصل (ج.م)',
            width: 18,
            isCurrency: true,
            value: (r) => r.collectedRent,
          },
          {
            key: 'outstandingRent',
            headerEn: 'Outstanding (EGP)',
            headerAr: 'المتبقي (ج.م)',
            width: 18,
            isCurrency: true,
            value: (r) => r.outstandingRent,
          },
          {
            key: 'expenses',
            headerEn: 'Expenses (EGP)',
            headerAr: 'المصروفات (ج.م)',
            width: 16,
            isCurrency: true,
            value: (r) => r.expenses,
          },
          {
            key: 'netCashFlow',
            headerEn: 'Net Cash Flow (EGP)',
            headerAr: 'صافي التدفق النقدي (ج.م)',
            width: 20,
            isCurrency: true,
            value: (r) => r.netCashFlow,
          },
          {
            key: 'collectionRate',
            headerEn: 'Collection Rate',
            headerAr: 'نسبة التحصيل',
            width: 15,
            isPercent: true,
            value: (r) => r.collectionRate,
          },
        ];
        return finalize(
          locale === 'ar' ? 'ربحية العقارات' : 'Property Profitability',
          `eirady-property-profitability-${report.fromDate}-to-${report.toDate}`,
          columns,
          report.rows,
        );
      }

      case FinancialReportType.MONTHLY_CASH_FLOW: {
        const report = await this.getMonthlyCashFlowReport(ownerId, query);
        const columns: ExportColumnDef<(typeof report.rows)[number]>[] = [
          {
            key: 'month',
            headerEn: 'Month',
            headerAr: 'الشهر',
            width: 14,
            value: (r) => r.month,
          },
          {
            key: 'expectedRent',
            headerEn: 'Expected Rent (EGP)',
            headerAr: 'الإيجار المتوقع (ج.م)',
            width: 20,
            isCurrency: true,
            value: (r) => r.expectedRent,
          },
          {
            key: 'collectedRent',
            headerEn: 'Collected Rent (EGP)',
            headerAr: 'الإيجار المحصل (ج.م)',
            width: 20,
            isCurrency: true,
            value: (r) => r.collectedRent,
          },
          {
            key: 'expenses',
            headerEn: 'Expenses (EGP)',
            headerAr: 'المصروفات (ج.م)',
            width: 18,
            isCurrency: true,
            value: (r) => r.expenses,
          },
          {
            key: 'netCashFlow',
            headerEn: 'Net Cash Flow (EGP)',
            headerAr: 'صافي التدفق النقدي (ج.م)',
            width: 20,
            isCurrency: true,
            value: (r) => r.netCashFlow,
          },
          {
            key: 'collectionRate',
            headerEn: 'Collection Rate',
            headerAr: 'نسبة التحصيل',
            width: 16,
            isPercent: true,
            value: (r) => r.collectionRate,
          },
        ];
        return finalize(
          locale === 'ar' ? 'التدفق النقدي الشهري' : 'Monthly Cash Flow',
          `eirady-monthly-cash-flow-${report.fromDate}-to-${report.toDate}`,
          columns,
          report.rows,
        );
      }

      default:
        throw new BadRequestException(
          `Unsupported report type: ${String(reportType)}`,
        );
    }
  }
}
