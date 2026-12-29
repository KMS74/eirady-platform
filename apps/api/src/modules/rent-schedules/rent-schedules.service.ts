import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type AuditAction as SharedAuditAction,
  type LeaseStatus,
  type PaginatedResponseWithSummary,
  type PaymentMethod,
  type RentEscalationType,
  type RentRoundingMode,
  type RentScheduleActiveAllocationDto,
  type RentScheduleAllocationsResponseDto,
  type RentScheduleDto,
  type RentScheduleHistoryEntryDto,
  type RentScheduleHistoryResponseDto,
  type RentSchedulesListSummaryDto,
  type RollbackRentSchedulePaymentResponseDto,
  type SupportedCurrency,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils.js';
import { toMoneyString, ZERO_DECIMAL } from '../../common/utils/decimal.utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import {
  buildMonthlyScheduleSpecs,
  deriveRentScheduleFinancialState,
} from './domain/rent-schedule-engine.js';
import { planSchedulePaymentRollback } from './domain/rent-schedule-payment-rollback.js';
import {
  evaluateScheduleRollback,
  extractScheduleSnapshot,
} from './domain/rent-schedule-rollback.js';
import type { ListRentSchedulesQueryDto } from './dto/list-rent-schedules-query.dto.js';
import type {
  RollbackRentScheduleDto,
  RollbackRentSchedulePaymentDto,
  UpdateRentScheduleDto,
  VoidRentScheduleDto,
} from './dto/update-rent-schedule.dto.js';

export interface ScheduleRecordWithRelations {
  id: string;
  leaseId: string;
  tenantId: string;
  unitId: string;
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
  amountDue: Prisma.Decimal;
  currency: string;
  isVoided: boolean;
  voidedAt: Date | null;
  voidReason: string | null;
  notes: string | null;
  tenant: { fullName: string };
  unit: {
    unitNumber: string;
    property: { id: string; name: string };
  };
  allocations: Array<{
    amount: Prisma.Decimal;
    isReversed: boolean;
    payment: { status: string };
  }>;
}

@Injectable()
export class RentSchedulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  mapScheduleToDto(
    schedule: ScheduleRecordWithRelations,
    todayIso: string,
  ): RentScheduleDto {
    let validAllocated = ZERO_DECIMAL;
    for (const alloc of schedule.allocations) {
      if (!alloc.isReversed && alloc.payment.status === 'POSTED') {
        validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
      }
    }

    const dueDateIso = toIsoDateString(schedule.dueDate);
    const derived = deriveRentScheduleFinancialState({
      amountDue: schedule.amountDue.toFixed(2),
      validAllocatedAmount: validAllocated,
      dueDateIso,
      todayIso,
      isVoided: schedule.isVoided,
    });

    return {
      id: schedule.id,
      leaseId: schedule.leaseId,
      tenantId: schedule.tenantId,
      tenantName: schedule.tenant.fullName,
      propertyId: schedule.unit.property.id,
      propertyName: schedule.unit.property.name,
      unitId: schedule.unitId,
      unitNumber: schedule.unit.unitNumber,
      periodStart: toIsoDateString(schedule.periodStart),
      periodEnd: toIsoDateString(schedule.periodEnd),
      dueDate: dueDateIso,
      amountDue: toMoneyString(schedule.amountDue),
      allocatedAmount: derived.allocatedAmount,
      outstandingAmount: derived.outstandingAmount,
      currency: (schedule.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      status: derived.status,
      isOverdueRemainder: derived.isOverdueRemainder,
      isVoided: schedule.isVoided,
      voidedAt: schedule.voidedAt ? schedule.voidedAt.toISOString() : null,
      voidReason: schedule.voidReason,
      notes: schedule.notes,
    };
  }

  /**
   * Idempotently generates missing monthly rent schedules for an ACTIVE lease.
   * Existing historical schedules are strictly preserved.
   */
  async generateForLease(
    ownerId: string,
    leaseId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<{ createdCount: number }> {
    const client = tx ?? this.prisma;
    const lease = await client.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        rentAmendments: {
          orderBy: { effectiveFromPeriodStart: 'asc' },
        },
        rentSchedules: {
          select: { periodStart: true },
        },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    if (lease.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Rent schedules can only be generated for ACTIVE leases',
      );
    }

    const startDateIso = toIsoDateString(lease.startDate);
    const contractEndIso = toIsoDateString(lease.endDate);
    const effectiveEndIso =
      lease.terminatedAt &&
      toIsoDateString(lease.terminatedAt) < contractEndIso
        ? toIsoDateString(lease.terminatedAt)
        : contractEndIso;

    // Determine initial base rent prior to any amendments
    const firstAmendment = lease.rentAmendments[0];
    const baseMonthlyRent = firstAmendment
      ? firstAmendment.previousRent.toFixed(2)
      : lease.monthlyRent.toFixed(2);

    const specs = buildMonthlyScheduleSpecs({
      startDateIso,
      endDateIso: effectiveEndIso,
      dueDay: lease.dueDay,
      baseMonthlyRent,
      escalation: {
        type: lease.escalationType as RentEscalationType,
        value: lease.escalationValue ? lease.escalationValue.toFixed(2) : null,
        intervalMonths: lease.escalationIntervalMonths,
        rounding: lease.escalationRounding as RentRoundingMode,
      },
      amendments: lease.rentAmendments.map((a) => ({
        effectiveFromPeriodStartIso: toIsoDateString(
          a.effectiveFromPeriodStart,
        ),
        newRent: a.newRent.toFixed(2),
      })),
    });

    const existingPeriodStarts = new Set(
      lease.rentSchedules.map((s) => toIsoDateString(s.periodStart)),
    );

    const missingRows = specs
      .filter((spec) => !existingPeriodStarts.has(spec.periodStartIso))
      .map((spec) => ({
        ownerId,
        leaseId: lease.id,
        tenantId: lease.tenantId,
        unitId: lease.unitId,
        periodStart: spec.periodStart,
        periodEnd: spec.periodEnd,
        dueDate: spec.dueDate,
        amountDue: new Prisma.Decimal(spec.amountDue.toFixed(2)),
        currency: lease.currency,
      }));

    if (missingRows.length === 0) {
      return { createdCount: 0 };
    }

    const created = await client.rentSchedule.createMany({
      data: missingRows,
      skipDuplicates: true,
    });

    return { createdCount: created.count };
  }

  async findAll(
    ownerId: string,
    timezone: string,
    query: ListRentSchedulesQueryDto,
  ): Promise<
    PaginatedResponseWithSummary<RentScheduleDto, RentSchedulesListSummaryDto>
  > {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const todayIso = getTodayIsoInTimezone(timezone);

    const dueDateFilter: Prisma.DateTimeFilter = {};
    if (query.fromDueDate) {
      dueDateFilter.gte = parseIsoDateToUtcMidnight(query.fromDueDate);
    }
    if (query.toDueDate) {
      dueDateFilter.lte = parseIsoDateToUtcMidnight(query.toDueDate);
    }

    const where: Prisma.RentScheduleWhereInput = {
      ownerId,
      ...(query.leaseId ? { leaseId: query.leaseId } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      ...(query.propertyId ? { lease: { propertyId: query.propertyId } } : {}),
      ...(query.fromDueDate || query.toDueDate
        ? { dueDate: dueDateFilter }
        : {}),
    };

    const hasDerivedStatusFilter = Boolean(query.status || query.overdueOnly);

    if (!hasDerivedStatusFilter) {
      const nonVoidedWhere: Prisma.RentScheduleWhereInput = {
        ...where,
        isVoided: false,
      };
      const skip = (page - 1) * limit;

      const [total, pageRecords, expectedAgg, allocatedAgg] = await Promise.all([
        this.prisma.rentSchedule.count({ where }),
        this.prisma.rentSchedule.findMany({
          where,
          include: {
            tenant: { select: { fullName: true } },
            unit: {
              select: {
                unitNumber: true,
                property: { select: { id: true, name: true } },
              },
            },
            allocations: {
              select: {
                amount: true,
                isReversed: true,
                payment: { select: { status: true } },
              },
            },
          },
          orderBy: [{ dueDate: 'asc' }, { periodStart: 'asc' }],
          skip,
          take: limit,
        }),
        this.prisma.rentSchedule.aggregate({
          where: nonVoidedWhere,
          _sum: { amountDue: true },
        }),
        this.prisma.paymentAllocation.aggregate({
          where: {
            ownerId,
            isReversed: false,
            payment: { status: 'POSTED' },
            rentSchedule: nonVoidedWhere,
          },
          _sum: { amount: true },
        }),
      ]);

      const expectedAmount = expectedAgg._sum.amountDue
        ? new Decimal(expectedAgg._sum.amountDue.toFixed(2))
        : ZERO_DECIMAL;
      const allocatedAmount = allocatedAgg._sum.amount
        ? new Decimal(allocatedAgg._sum.amount.toFixed(2))
        : ZERO_DECIMAL;
      const outstandingAmount = Decimal.max(
        ZERO_DECIMAL,
        expectedAmount.minus(allocatedAmount),
      );

      return {
        data: pageRecords.map((r) => this.mapScheduleToDto(r, todayIso)),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
        summary: {
          expectedAmount: expectedAmount.toFixed(2),
          allocatedAmount: allocatedAmount.toFixed(2),
          outstandingAmount: outstandingAmount.toFixed(2),
        },
      };
    }

    const records = await this.prisma.rentSchedule.findMany({
      where,
      include: {
        tenant: { select: { fullName: true } },
        unit: {
          select: {
            unitNumber: true,
            property: { select: { id: true, name: true } },
          },
        },
        allocations: {
          select: {
            amount: true,
            isReversed: true,
            payment: { select: { status: true } },
          },
        },
      },
      orderBy: [{ dueDate: 'asc' }, { periodStart: 'asc' }],
    });

    let mapped = records.map((r) => this.mapScheduleToDto(r, todayIso));

    if (query.status) {
      mapped = mapped.filter((item) => item.status === query.status);
    }
    if (query.overdueOnly) {
      mapped = mapped.filter(
        (item) => item.status === 'OVERDUE' || item.isOverdueRemainder,
      );
    }

    let expectedAmount = ZERO_DECIMAL;
    let allocatedAmount = ZERO_DECIMAL;
    let outstandingAmount = ZERO_DECIMAL;
    for (const item of mapped) {
      if (item.isVoided) {
        continue;
      }
      expectedAmount = expectedAmount.plus(item.amountDue);
      allocatedAmount = allocatedAmount.plus(item.allocatedAmount);
      outstandingAmount = outstandingAmount.plus(item.outstandingAmount);
    }

    const total = mapped.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const startIdx = (page - 1) * limit;

    return {
      data: mapped.slice(startIdx, startIdx + limit),
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
      summary: {
        expectedAmount: toMoneyString(expectedAmount),
        allocatedAmount: toMoneyString(allocatedAmount),
        outstandingAmount: toMoneyString(outstandingAmount),
      },
    };
  }

  async findOne(
    ownerId: string,
    timezone: string,
    scheduleId: string,
  ): Promise<RentScheduleDto> {
    const schedule = await this.prisma.rentSchedule.findFirst({
      where: { id: scheduleId, ownerId },
      include: {
        tenant: { select: { fullName: true } },
        unit: {
          select: {
            unitNumber: true,
            property: { select: { id: true, name: true } },
          },
        },
        allocations: {
          select: {
            amount: true,
            isReversed: true,
            payment: { select: { status: true } },
          },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Rent schedule not found');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapScheduleToDto(schedule, todayIso);
  }

  async updateControlled(
    ownerId: string,
    timezone: string,
    scheduleId: string,
    dto: UpdateRentScheduleDto,
  ): Promise<RentScheduleDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.lockScheduleAndParentLeaseOrThrow(tx, ownerId, scheduleId);

      const existing = await tx.rentSchedule.findFirst({
        where: { id: scheduleId, ownerId },
        include: {
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException('Rent schedule not found');
      }

      if (existing.isVoided) {
        throw new ConflictException('Cannot modify a voided rent schedule');
      }

      let validAllocated = ZERO_DECIMAL;
      for (const alloc of existing.allocations) {
        if (!alloc.isReversed && alloc.payment.status === 'POSTED') {
          validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
        }
      }

      if (dto.amountDue !== undefined) {
        const nextAmount = new Decimal(dto.amountDue);
        if (nextAmount.lt(validAllocated)) {
          throw new ConflictException(
            `Cannot reduce amountDue (${nextAmount.toFixed(2)}) below already allocated amount (${validAllocated.toFixed(2)})`,
          );
        }
      }

      const record = await tx.rentSchedule.update({
        where: { id: scheduleId },
        data: {
          ...(dto.dueDate !== undefined
            ? { dueDate: parseIsoDateToUtcMidnight(dto.dueDate) }
            : {}),
          ...(dto.amountDue !== undefined
            ? { amountDue: new Prisma.Decimal(dto.amountDue) }
            : {}),
          ...(dto.notes !== undefined
            ? {
                notes:
                  dto.notes && dto.notes.trim().length > 0
                    ? dto.notes.trim()
                    : null,
              }
            : {}),
        },
        include: {
          tenant: { select: { fullName: true } },
          unit: {
            select: {
              unitNumber: true,
              property: { select: { id: true, name: true } },
            },
          },
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'RENT_SCHEDULE',
          entityId: record.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            dueDate: toIsoDateString(existing.dueDate),
            amountDue: existing.amountDue.toFixed(2),
            notes: existing.notes,
            isVoided: existing.isVoided,
            voidReason: existing.voidReason,
          },
          afterSnapshot: {
            dueDate: toIsoDateString(record.dueDate),
            amountDue: record.amountDue.toFixed(2),
            notes: record.notes,
            isVoided: record.isVoided,
            voidReason: record.voidReason,
          },
          reason: dto.reason.trim(),
        },
        tx,
      );

      return record;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapScheduleToDto(updated, todayIso);
  }

  async voidSchedule(
    ownerId: string,
    timezone: string,
    scheduleId: string,
    dto: VoidRentScheduleDto,
  ): Promise<RentScheduleDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.lockScheduleAndParentLeaseOrThrow(tx, ownerId, scheduleId);

      const existing = await tx.rentSchedule.findFirst({
        where: { id: scheduleId, ownerId },
        include: {
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException('Rent schedule not found');
      }

      if (existing.isVoided) {
        throw new ConflictException('Rent schedule is already voided');
      }

      const hasValidAllocation = existing.allocations.some(
        (a) => !a.isReversed && a.payment.status === 'POSTED',
      );
      if (hasValidAllocation) {
        throw new ConflictException(
          'Cannot void a rent schedule that has active payment allocations',
        );
      }

      const record = await tx.rentSchedule.update({
        where: { id: scheduleId },
        data: {
          isVoided: true,
          voidedAt: new Date(),
          voidReason: dto.reason.trim(),
        },
        include: {
          tenant: { select: { fullName: true } },
          unit: {
            select: {
              unitNumber: true,
              property: { select: { id: true, name: true } },
            },
          },
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'RENT_SCHEDULE',
          entityId: record.id,
          action: AuditAction.ARCHIVE,
          beforeSnapshot: {
            dueDate: toIsoDateString(existing.dueDate),
            amountDue: existing.amountDue.toFixed(2),
            notes: existing.notes,
            isVoided: false,
            voidReason: null,
          },
          afterSnapshot: {
            dueDate: toIsoDateString(record.dueDate),
            amountDue: record.amountDue.toFixed(2),
            notes: record.notes,
            isVoided: true,
            voidReason: record.voidReason,
          },
          reason: dto.reason.trim(),
        },
        tx,
      );

      return record;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapScheduleToDto(updated, todayIso);
  }

  async getHistory(
    ownerId: string,
    timezone: string,
    scheduleId: string,
  ): Promise<RentScheduleHistoryResponseDto> {
    const schedule = await this.prisma.rentSchedule.findFirst({
      where: { id: scheduleId, ownerId },
      include: {
        lease: { select: { status: true, terminatedAt: true } },
        tenant: { select: { fullName: true } },
        unit: {
          select: {
            unitNumber: true,
            property: { select: { id: true, name: true } },
          },
        },
        allocations: {
          select: {
            amount: true,
            isReversed: true,
            payment: { select: { status: true } },
          },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Rent schedule not found');
    }

    const logs = await this.prisma.auditLog.findMany({
      where: {
        ownerId,
        entityType: 'RENT_SCHEDULE',
        entityId: scheduleId,
      },
      include: {
        actor: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    let validAllocated = ZERO_DECIMAL;
    for (const alloc of schedule.allocations) {
      if (!alloc.isReversed && alloc.payment.status === 'POSTED') {
        validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
      }
    }

    const currentState = {
      dueDateIso: toIsoDateString(schedule.dueDate),
      amountDue: schedule.amountDue.toFixed(2),
      notes: schedule.notes,
      isVoided: schedule.isVoided,
      voidReason: schedule.voidReason,
      periodStartIso: toIsoDateString(schedule.periodStart),
    };

    const rollbackContext = {
      validAllocatedAmount: validAllocated,
      leaseStatus: schedule.lease.status as LeaseStatus,
      leaseTerminatedAtIso: schedule.lease.terminatedAt
        ? toIsoDateString(schedule.lease.terminatedAt)
        : null,
    };

    const entries: RentScheduleHistoryEntryDto[] = logs.map((log) => {
      const beforeSnapshot = extractScheduleSnapshot(log.beforeSnapshot);
      const afterSnapshot = extractScheduleSnapshot(log.afterSnapshot);
      const evaluation = evaluateScheduleRollback({
        current: currentState,
        entryAction: log.action,
        beforeSnapshot,
        context: rollbackContext,
      });

      return {
        id: log.id,
        action: log.action as SharedAuditAction,
        beforeSnapshot,
        afterSnapshot,
        reason: log.reason,
        actorName: log.actor?.fullName ?? null,
        createdAt: log.createdAt.toISOString(),
        canRollback: evaluation.allowed,
        rollbackDisabledReason: evaluation.allowed ? null : evaluation.message,
      };
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return {
      schedule: this.mapScheduleToDto(schedule, todayIso),
      entries,
    };
  }

  async rollback(
    ownerId: string,
    timezone: string,
    scheduleId: string,
    dto: RollbackRentScheduleDto,
  ): Promise<RentScheduleDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.lockScheduleAndParentLeaseOrThrow(tx, ownerId, scheduleId);

      const existing = await tx.rentSchedule.findFirst({
        where: { id: scheduleId, ownerId },
        include: {
          lease: { select: { status: true, terminatedAt: true } },
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException('Rent schedule not found');
      }

      const targetLog = dto.auditLogId
        ? await tx.auditLog.findFirst({
            where: {
              id: dto.auditLogId,
              ownerId,
              entityType: 'RENT_SCHEDULE',
              entityId: scheduleId,
            },
          })
        : await tx.auditLog.findFirst({
            where: {
              ownerId,
              entityType: 'RENT_SCHEDULE',
              entityId: scheduleId,
              action: {
                in: [
                  AuditAction.UPDATE,
                  AuditAction.ARCHIVE,
                  AuditAction.REVERSE,
                ],
              },
            },
            orderBy: { createdAt: 'desc' },
          });

      if (!targetLog) {
        throw new NotFoundException(
          'No reversible audit history entry found for this rent schedule',
        );
      }

      let validAllocated = ZERO_DECIMAL;
      for (const alloc of existing.allocations) {
        if (!alloc.isReversed && alloc.payment.status === 'POSTED') {
          validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
        }
      }

      const beforeSnapshot = extractScheduleSnapshot(targetLog.beforeSnapshot);
      const evaluation = evaluateScheduleRollback({
        current: {
          dueDateIso: toIsoDateString(existing.dueDate),
          amountDue: existing.amountDue.toFixed(2),
          notes: existing.notes,
          isVoided: existing.isVoided,
          voidReason: existing.voidReason,
          periodStartIso: toIsoDateString(existing.periodStart),
        },
        entryAction: targetLog.action,
        beforeSnapshot,
        context: {
          validAllocatedAmount: validAllocated,
          leaseStatus: existing.lease.status as LeaseStatus,
          leaseTerminatedAtIso: existing.lease.terminatedAt
            ? toIsoDateString(existing.lease.terminatedAt)
            : null,
        },
      });

      if (!evaluation.allowed) {
        throw new ConflictException(evaluation.message);
      }

      const { target } = evaluation;
      const record = await tx.rentSchedule.update({
        where: { id: scheduleId },
        data: {
          dueDate: parseIsoDateToUtcMidnight(target.dueDateIso),
          amountDue: new Prisma.Decimal(target.amountDue),
          notes: target.notes,
          isVoided: target.isVoided,
          voidedAt: target.isVoided ? (existing.voidedAt ?? new Date()) : null,
          voidReason: target.isVoided ? target.voidReason : null,
        },
        include: {
          tenant: { select: { fullName: true } },
          unit: {
            select: {
              unitNumber: true,
              property: { select: { id: true, name: true } },
            },
          },
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'RENT_SCHEDULE',
          entityId: record.id,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            dueDate: toIsoDateString(existing.dueDate),
            amountDue: existing.amountDue.toFixed(2),
            notes: existing.notes,
            isVoided: existing.isVoided,
            voidReason: existing.voidReason,
          },
          afterSnapshot: {
            dueDate: toIsoDateString(record.dueDate),
            amountDue: record.amountDue.toFixed(2),
            notes: record.notes,
            isVoided: record.isVoided,
            voidReason: record.voidReason,
            rolledBackAuditLogId: targetLog.id,
          },
          reason: dto.reason.trim(),
        },
        tx,
      );

      return record;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapScheduleToDto(updated, todayIso);
  }

  async getActiveAllocations(
    ownerId: string,
    timezone: string,
    scheduleId: string,
  ): Promise<RentScheduleAllocationsResponseDto> {
    const schedule = await this.prisma.rentSchedule.findFirst({
      where: { id: scheduleId, ownerId },
      include: {
        tenant: { select: { fullName: true } },
        unit: {
          select: {
            unitNumber: true,
            property: { select: { id: true, name: true } },
          },
        },
        allocations: {
          select: {
            id: true,
            paymentId: true,
            amount: true,
            isReversed: true,
            createdAt: true,
            payment: {
              select: {
                id: true,
                amount: true,
                paymentDate: true,
                paymentMethod: true,
                referenceNumber: true,
                notes: true,
                status: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Rent schedule not found');
    }

    const activeScheduleAllocs = schedule.allocations.filter(
      (a) => !a.isReversed && a.payment.status === 'POSTED',
    );

    const paymentIds = Array.from(
      new Set(activeScheduleAllocs.map((a) => a.paymentId)),
    );

    const siblingAllocations =
      paymentIds.length > 0
        ? await this.prisma.paymentAllocation.findMany({
            where: {
              ownerId,
              paymentId: { in: paymentIds },
              rentScheduleId: { not: scheduleId },
              isReversed: false,
              payment: { status: 'POSTED' },
            },
            include: {
              rentSchedule: {
                select: {
                  periodStart: true,
                  periodEnd: true,
                  dueDate: true,
                },
              },
            },
            orderBy: { rentSchedule: { dueDate: 'asc' } },
          })
        : [];

    const siblingsByPaymentId = new Map<
      string,
      RentScheduleActiveAllocationDto['otherAffectedSchedules']
    >();
    for (const sib of siblingAllocations) {
      const list = siblingsByPaymentId.get(sib.paymentId) ?? [];
      list.push({
        allocationId: sib.id,
        rentScheduleId: sib.rentScheduleId,
        periodStart: toIsoDateString(sib.rentSchedule.periodStart),
        periodEnd: toIsoDateString(sib.rentSchedule.periodEnd),
        dueDate: toIsoDateString(sib.rentSchedule.dueDate),
        allocatedAmount: toMoneyString(sib.amount),
      });
      siblingsByPaymentId.set(sib.paymentId, list);
    }

    const activeAllocations: RentScheduleActiveAllocationDto[] =
      activeScheduleAllocs.map((a) => ({
        allocationId: a.id,
        paymentId: a.paymentId,
        allocatedAmount: toMoneyString(a.amount),
        allocatedAt: a.createdAt.toISOString(),
        paymentAmount: toMoneyString(a.payment.amount),
        paymentDate: toIsoDateString(a.payment.paymentDate),
        paymentMethod: a.payment.paymentMethod as PaymentMethod,
        referenceNumber: a.payment.referenceNumber,
        notes: a.payment.notes,
        otherAffectedSchedules: siblingsByPaymentId.get(a.paymentId) ?? [],
      }));

    const todayIso = getTodayIsoInTimezone(timezone);
    return {
      schedule: this.mapScheduleToDto(schedule, todayIso),
      activeAllocations,
    };
  }

  async rollbackPayment(
    ownerId: string,
    timezone: string,
    scheduleId: string,
    dto: RollbackRentSchedulePaymentDto,
  ): Promise<RollbackRentSchedulePaymentResponseDto> {
    const trimmedReason = dto.reason.trim();

    const result = await this.prisma.$transaction(async (tx) => {
      const scheduleLookup = await tx.rentSchedule.findFirst({
        where: { id: scheduleId, ownerId },
        select: { id: true, leaseId: true },
      });

      if (!scheduleLookup) {
        throw new NotFoundException('Rent schedule not found');
      }

      // Acquire row-level locks in deterministic order matching PaymentsService:
      // 1) Lease -> 2) Payments -> 3) RentSchedules
      await tx.$queryRaw`
        SELECT id
        FROM "leases"
        WHERE id = ${scheduleLookup.leaseId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;

      await tx.$queryRaw`
        SELECT id
        FROM "payments"
        WHERE lease_id = ${scheduleLookup.leaseId}::uuid AND owner_id = ${ownerId}::uuid
        ORDER BY id ASC
        FOR UPDATE
      `;

      await tx.$queryRaw`
        SELECT id
        FROM "rent_schedules"
        WHERE lease_id = ${scheduleLookup.leaseId}::uuid AND owner_id = ${ownerId}::uuid
        ORDER BY due_date ASC, period_start ASC, id ASC
        FOR UPDATE
      `;

      const schedule = await tx.rentSchedule.findFirst({
        where: { id: scheduleId, ownerId },
        include: {
          allocations: {
            where: {
              isReversed: false,
              payment: { status: 'POSTED' },
            },
            select: {
              id: true,
              paymentId: true,
              rentScheduleId: true,
              amount: true,
            },
          },
        },
      });

      if (!schedule) {
        throw new NotFoundException('Rent schedule not found');
      }

      const involvedPaymentIds = Array.from(
        new Set(schedule.allocations.map((a) => a.paymentId)),
      );

      const allPaymentActiveAllocations =
        involvedPaymentIds.length > 0
          ? await tx.paymentAllocation.findMany({
              where: {
                ownerId,
                paymentId: { in: involvedPaymentIds },
                isReversed: false,
                payment: { status: 'POSTED' },
              },
              select: {
                id: true,
                paymentId: true,
                rentScheduleId: true,
                amount: true,
              },
            })
          : [];

      const evaluation = planSchedulePaymentRollback({
        targetScheduleId: scheduleId,
        isVoided: schedule.isVoided,
        mode: dto.mode,
        scheduleActiveAllocations: schedule.allocations.map((a) => ({
          allocationId: a.id,
          paymentId: a.paymentId,
          rentScheduleId: a.rentScheduleId,
          amount: a.amount.toFixed(2),
        })),
        allPaymentActiveAllocations: allPaymentActiveAllocations.map((a) => ({
          allocationId: a.id,
          paymentId: a.paymentId,
          rentScheduleId: a.rentScheduleId,
          amount: a.amount.toFixed(2),
        })),
        requestedAllocationIds: dto.allocationIds,
      });

      if (!evaluation.allowed) {
        throw new ConflictException(evaluation.message);
      }

      const { plan } = evaluation;
      const now = new Date();

      const beforeAllocatedTotal = schedule.allocations.reduce(
        (acc, a) => acc.plus(a.amount.toFixed(2)),
        ZERO_DECIMAL,
      );
      const afterAllocatedTotal = Decimal.max(
        ZERO_DECIMAL,
        beforeAllocatedTotal.minus(plan.rolledBackScheduleAmount),
      );

      let reversedAllocationsCount = 0;
      const reversedPaymentIds: string[] = [];
      const unallocatedPaymentIds: string[] = [];

      if (plan.mode === 'REVERSE_PAYMENT') {
        const paymentsToReverse = await tx.payment.findMany({
          where: {
            ownerId,
            id: { in: plan.targetPaymentIds },
            status: 'POSTED',
          },
          select: { id: true, amount: true },
        });

        for (const pay of paymentsToReverse) {
          await tx.payment.update({
            where: { id: pay.id },
            data: {
              status: 'REVERSED',
              reversedAt: now,
              reversedByUserId: ownerId,
              reversalReason: trimmedReason,
            },
          });

          const reversedForPay = await tx.paymentAllocation.updateMany({
            where: {
              ownerId,
              paymentId: pay.id,
              isReversed: false,
            },
            data: {
              isReversed: true,
              reversedAt: now,
            },
          });

          reversedAllocationsCount += reversedForPay.count;
          reversedPaymentIds.push(pay.id);

          await this.auditLogs.record(
            {
              ownerId,
              actorUserId: ownerId,
              entityType: 'PAYMENT',
              entityId: pay.id,
              action: AuditAction.REVERSE,
              beforeSnapshot: {
                status: 'POSTED',
                amount: pay.amount.toFixed(2),
              },
              afterSnapshot: {
                status: 'REVERSED',
                reversedAllocationsCount: reversedForPay.count,
                reversalReason: trimmedReason,
                initiatedFromRentScheduleId: scheduleId,
              },
              reason: trimmedReason,
            },
            tx,
          );
        }
      } else {
        const reversedAllocs = await tx.paymentAllocation.updateMany({
          where: {
            ownerId,
            id: { in: plan.targetAllocationIds },
            rentScheduleId: scheduleId,
            isReversed: false,
          },
          data: {
            isReversed: true,
            reversedAt: now,
          },
        });

        reversedAllocationsCount = reversedAllocs.count;
        unallocatedPaymentIds.push(...plan.targetPaymentIds);

        for (const paymentId of plan.targetPaymentIds) {
          const releasedAmount =
            plan.perPaymentUnallocatedAmounts[paymentId] ?? ZERO_DECIMAL;
          await this.auditLogs.record(
            {
              ownerId,
              actorUserId: ownerId,
              entityType: 'PAYMENT',
              entityId: paymentId,
              action: AuditAction.REVERSE,
              beforeSnapshot: {
                rentScheduleId: scheduleId,
                allocatedToSchedule: releasedAmount.toFixed(2),
              },
              afterSnapshot: {
                rentScheduleId: scheduleId,
                allocatedToSchedule: '0.00',
                releasedToUnallocatedCredit: releasedAmount.toFixed(2),
                rollbackMode: 'UNALLOCATE_ONLY',
              },
              reason: trimmedReason,
            },
            tx,
          );
        }
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'RENT_SCHEDULE',
          entityId: scheduleId,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            allocatedAmount: beforeAllocatedTotal.toFixed(2),
          },
          afterSnapshot: {
            allocatedAmount: afterAllocatedTotal.toFixed(2),
            rollbackMode: plan.mode,
            rolledBackAmount: plan.rolledBackScheduleAmount.toFixed(2),
            reversedAllocationsCount,
            reversedPaymentIds,
            unallocatedPaymentIds,
            affectedScheduleIds: plan.affectedScheduleIds,
          },
          reason: trimmedReason,
        },
        tx,
      );

      const refreshed = await tx.rentSchedule.findFirstOrThrow({
        where: { id: scheduleId, ownerId },
        include: {
          tenant: { select: { fullName: true } },
          unit: {
            select: {
              unitNumber: true,
              property: { select: { id: true, name: true } },
            },
          },
          allocations: {
            select: {
              amount: true,
              isReversed: true,
              payment: { select: { status: true } },
            },
          },
        },
      });

      return {
        refreshed,
        plan,
        reversedAllocationsCount,
        reversedPaymentIds,
        unallocatedPaymentIds,
      };
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return {
      schedule: this.mapScheduleToDto(result.refreshed, todayIso),
      mode: result.plan.mode,
      rolledBackAmount: result.plan.rolledBackScheduleAmount.toFixed(2),
      reversedAllocationsCount: result.reversedAllocationsCount,
      reversedPaymentIds: result.reversedPaymentIds,
      unallocatedPaymentIds: result.unallocatedPaymentIds,
      affectedScheduleIds: result.plan.affectedScheduleIds,
    };
  }

  /**
   * Acquires row-level FOR UPDATE locks in canonical hierarchy order:
   * 1) Parent Lease -> 2) Target RentSchedule
   * This strictly serializes schedule edits/voids/rollbacks against concurrent
   * payment allocations in PaymentsService without risk of deadlocks (C2).
   */
  private async lockScheduleAndParentLeaseOrThrow(
    tx: Prisma.TransactionClient,
    ownerId: string,
    scheduleId: string,
  ): Promise<void> {
    const scheduleLookup = await tx.rentSchedule.findFirst({
      where: { id: scheduleId, ownerId },
      select: { id: true, leaseId: true },
    });
    if (!scheduleLookup) {
      throw new NotFoundException('Rent schedule not found');
    }

    await tx.$queryRaw`
      SELECT id
      FROM "leases"
      WHERE id = ${scheduleLookup.leaseId}::uuid AND owner_id = ${ownerId}::uuid
      FOR UPDATE
    `;

    await tx.$queryRaw`
      SELECT id
      FROM "rent_schedules"
      WHERE id = ${scheduleId}::uuid AND owner_id = ${ownerId}::uuid
      FOR UPDATE
    `;
  }
}
