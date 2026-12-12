import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type PaginatedResponse,
  type RentScheduleDto,
  type SupportedCurrency,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import Decimal from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils';
import { toMoneyString, ZERO_DECIMAL } from '../../common/utils/decimal.utils';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  buildMonthlyScheduleSpecs,
  deriveRentScheduleFinancialState,
} from './domain/rent-schedule-engine';
import type { ListRentSchedulesQueryDto } from './dto/list-rent-schedules-query.dto';
import type {
  UpdateRentScheduleDto,
  VoidRentScheduleDto,
} from './dto/update-rent-schedule.dto';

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
  ): Promise<PaginatedResponse<RentScheduleDto>> {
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
    const existing = await this.prisma.rentSchedule.findFirst({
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

    const updated = await this.prisma.$transaction(async (tx) => {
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
          },
          afterSnapshot: {
            dueDate: toIsoDateString(record.dueDate),
            amountDue: record.amountDue.toFixed(2),
            notes: record.notes,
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
    const existing = await this.prisma.rentSchedule.findFirst({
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

    const updated = await this.prisma.$transaction(async (tx) => {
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
          beforeSnapshot: { isVoided: false },
          afterSnapshot: { isVoided: true, voidReason: record.voidReason },
          reason: dto.reason.trim(),
        },
        tx,
      );

      return record;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapScheduleToDto(updated, todayIso);
  }
}
