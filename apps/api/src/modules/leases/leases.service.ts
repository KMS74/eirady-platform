import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type DepositTransactionDto,
  type DepositTransactionType,
  type LeaseDetailDto,
  type LeaseDto,
  type LeaseStatus,
  type PaginatedResponse,
  type PaymentMethod,
  type RentAmendmentDto,
  type SupportedCurrency,
  type TransactionStatus,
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
import { AttachmentsService } from '../attachments/attachments.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  RentSchedulesService,
  type ScheduleRecordWithRelations,
} from '../rent-schedules/rent-schedules.service';
import { calculateDepositSummary } from './domain/deposit-calculator';
import type { CreateLeaseDto } from './dto/create-lease.dto';
import type {
  AmendLeaseRentDto,
  CreateDepositTransactionDto,
  ListLeasesQueryDto,
  ReverseDepositTransactionDto,
  TerminateLeaseDto,
  UpdateLeaseDto,
} from './dto/lease-actions.dto';

interface LeaseForListMapping {
  id: string;
  propertyId: string;
  unitId: string;
  tenantId: string;
  startDate: Date;
  endDate: Date;
  monthlyRent: Prisma.Decimal;
  dueDay: number;
  securityDeposit: Prisma.Decimal;
  currency: string;
  status: string;
  terminatedAt: Date | null;
  terminationReason: string | null;
  contractAttachmentId: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: { name: string };
  unit: { unitNumber: string };
  tenant: { fullName: string; phone: string };
  rentSchedules: Array<{
    dueDate: Date;
    amountDue: Prisma.Decimal;
    isVoided: boolean;
    allocations: Array<{
      amount: Prisma.Decimal;
      isReversed: boolean;
      payment: { status: string };
    }>;
  }>;
  payments: Array<{
    amount: Prisma.Decimal;
    status: string;
    allocations: Array<{
      amount: Prisma.Decimal;
      isReversed: boolean;
    }>;
  }>;
}

@Injectable()
export class LeasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rentSchedulesService: RentSchedulesService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private mapLeaseToDto(
    lease: LeaseForListMapping,
    todayIso: string,
  ): LeaseDto {
    let totalExpected = ZERO_DECIMAL;
    let totalCollectedAllocations = ZERO_DECIMAL;
    let dueToDateOutstanding = ZERO_DECIMAL;

    for (const sched of lease.rentSchedules) {
      if (sched.isVoided) {
        continue;
      }
      const due = new Decimal(sched.amountDue.toFixed(2));
      totalExpected = totalExpected.plus(due);

      let validAlloc = ZERO_DECIMAL;
      for (const alloc of sched.allocations) {
        if (!alloc.isReversed && alloc.payment.status === 'POSTED') {
          validAlloc = validAlloc.plus(alloc.amount.toFixed(2));
        }
      }
      totalCollectedAllocations = totalCollectedAllocations.plus(validAlloc);

      const dueIso = toIsoDateString(sched.dueDate);
      if (dueIso <= todayIso) {
        dueToDateOutstanding = dueToDateOutstanding.plus(
          Decimal.max(ZERO_DECIMAL, due.minus(validAlloc)),
        );
      }
    }

    let unallocatedCredit = ZERO_DECIMAL;
    for (const pay of lease.payments) {
      if (pay.status !== 'POSTED') {
        continue;
      }
      const payAmt = new Decimal(pay.amount.toFixed(2));
      let payAlloc = ZERO_DECIMAL;
      for (const alloc of pay.allocations) {
        if (!alloc.isReversed) {
          payAlloc = payAlloc.plus(alloc.amount.toFixed(2));
        }
      }
      unallocatedCredit = unallocatedCredit.plus(
        Decimal.max(ZERO_DECIMAL, payAmt.minus(payAlloc)),
      );
    }

    return {
      id: lease.id,
      propertyId: lease.propertyId,
      propertyName: lease.property.name,
      unitId: lease.unitId,
      unitNumber: lease.unit.unitNumber,
      tenantId: lease.tenantId,
      tenantName: lease.tenant.fullName,
      tenantPhone: lease.tenant.phone,
      startDate: toIsoDateString(lease.startDate),
      endDate: toIsoDateString(lease.endDate),
      monthlyRent: toMoneyString(lease.monthlyRent),
      dueDay: lease.dueDay,
      securityDeposit: toMoneyString(lease.securityDeposit),
      currency: (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      status: lease.status as LeaseStatus,
      terminatedAt: lease.terminatedAt
        ? toIsoDateString(lease.terminatedAt)
        : null,
      terminationReason: lease.terminationReason,
      contractAttachmentId: lease.contractAttachmentId,
      notes: lease.notes,
      totalExpectedRent: totalExpected.toFixed(2),
      totalCollectedAllocations: totalCollectedAllocations.toFixed(2),
      dueToDateOutstanding: dueToDateOutstanding.toFixed(2),
      unallocatedCredit: unallocatedCredit.toFixed(2),
      createdAt: lease.createdAt.toISOString(),
      updatedAt: lease.updatedAt.toISOString(),
    };
  }

  async create(
    ownerId: string,
    timezone: string,
    dto: CreateLeaseDto,
  ): Promise<LeaseDetailDto> {
    const startDate = parseIsoDateToUtcMidnight(dto.startDate);
    const endDate = parseIsoDateToUtcMidnight(dto.endDate);
    if (endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException(
        'Lease endDate must be on or after startDate',
      );
    }

    const [property, unit, tenant] = await Promise.all([
      this.prisma.property.findFirst({
        where: { id: dto.propertyId, ownerId },
      }),
      this.prisma.unit.findFirst({
        where: { id: dto.unitId, propertyId: dto.propertyId, ownerId },
      }),
      this.prisma.tenant.findFirst({
        where: { id: dto.tenantId, ownerId },
      }),
    ]);

    if (!property) {
      throw new NotFoundException('Property not found');
    }
    if (!unit) {
      throw new NotFoundException('Unit not found under the selected property');
    }
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    if (dto.contractAttachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.contractAttachmentId,
      );
    }

    const desiredStatus = dto.status ?? 'ACTIVE';
    if (desiredStatus === 'ACTIVE') {
      if (property.status === 'ARCHIVED') {
        throw new ConflictException(
          'Cannot create an active lease on an archived property',
        );
      }
      if (unit.administrativeStatus === 'ARCHIVED') {
        throw new ConflictException(
          'Cannot create an active lease on an archived unit',
        );
      }
      await this.assertNoOverlappingActiveLease(
        ownerId,
        dto.unitId,
        startDate,
        endDate,
      );
    }

    const createdId = await this.prisma.$transaction(async (tx) => {
      const lease = await tx.lease.create({
        data: {
          ownerId,
          propertyId: dto.propertyId,
          unitId: dto.unitId,
          tenantId: dto.tenantId,
          startDate,
          endDate,
          monthlyRent: new Prisma.Decimal(dto.monthlyRent),
          dueDay: dto.dueDay,
          securityDeposit: new Prisma.Decimal(dto.securityDeposit ?? 0),
          currency: dto.currency ?? DEFAULT_CURRENCY,
          contractAttachmentId: dto.contractAttachmentId ?? null,
          status: desiredStatus,
          notes:
            dto.notes && dto.notes.trim().length > 0 ? dto.notes.trim() : null,
        },
      });

      if (desiredStatus === 'ACTIVE') {
        await this.rentSchedulesService.generateForLease(
          ownerId,
          lease.id,
          tx,
        );
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: lease.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            unitId: lease.unitId,
            tenantId: lease.tenantId,
            startDate: dto.startDate,
            endDate: dto.endDate,
            monthlyRent: lease.monthlyRent.toFixed(2),
            dueDay: lease.dueDay,
            status: lease.status,
          },
        },
        tx,
      );

      return lease.id;
    });

    return this.findOne(ownerId, timezone, createdId);
  }

  async findAll(
    ownerId: string,
    timezone: string,
    query: ListLeasesQueryDto,
  ): Promise<PaginatedResponse<LeaseDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const todayIso = getTodayIsoInTimezone(timezone);

    const where: Prisma.LeaseWhereInput = {
      ownerId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              {
                tenant: {
                  fullName: {
                    contains: query.search.trim(),
                    mode: 'insensitive',
                  },
                },
              },
              {
                unit: {
                  unitNumber: {
                    contains: query.search.trim(),
                    mode: 'insensitive',
                  },
                },
              },
              {
                property: {
                  name: {
                    contains: query.search.trim(),
                    mode: 'insensitive',
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, records] = await Promise.all([
      this.prisma.lease.count({ where }),
      this.prisma.lease.findMany({
        where,
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
          tenant: { select: { fullName: true, phone: true } },
          rentSchedules: {
            select: {
              dueDate: true,
              amountDue: true,
              isVoided: true,
              allocations: {
                select: {
                  amount: true,
                  isReversed: true,
                  payment: { select: { status: true } },
                },
              },
            },
          },
          payments: {
            select: {
              amount: true,
              status: true,
              allocations: {
                select: {
                  amount: true,
                  isReversed: true,
                },
              },
            },
          },
        },
        orderBy: [{ status: 'asc' }, { startDate: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: records.map((r) => this.mapLeaseToDto(r, todayIso)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(
    ownerId: string,
    timezone: string,
    leaseId: string,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        property: { select: { id: true, name: true } },
        unit: {
          select: {
            id: true,
            unitNumber: true,
            property: { select: { id: true, name: true } },
          },
        },
        tenant: { select: { fullName: true, phone: true } },
        contractAttachment: true,
        rentAmendments: {
          orderBy: { effectiveFromPeriodStart: 'desc' },
        },
        rentSchedules: {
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
          orderBy: { periodStart: 'asc' },
        },
        payments: {
          select: {
            amount: true,
            status: true,
            allocations: {
              select: {
                amount: true,
                isReversed: true,
              },
            },
          },
        },
        depositTransactions: {
          orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    const baseDto = this.mapLeaseToDto(lease, todayIso);

    let contractAttachmentDto = null;
    if (lease.contractAttachment) {
      const signed = await this.attachmentsService.getDownloadUrl(
        ownerId,
        lease.contractAttachment.id,
      );
      contractAttachmentDto = this.attachmentsService.toDto(
        lease.contractAttachment,
        signed.downloadUrl,
      );
    }

    const rentSchedulesDto = lease.rentSchedules.map((sched) =>
      this.rentSchedulesService.mapScheduleToDto(
        sched as ScheduleRecordWithRelations,
        todayIso,
      ),
    );

    const rentAmendmentsDto: RentAmendmentDto[] = lease.rentAmendments.map(
      (a) => ({
        id: a.id,
        leaseId: a.leaseId,
        effectiveFromPeriodStart: toIsoDateString(a.effectiveFromPeriodStart),
        previousRent: toMoneyString(a.previousRent),
        newRent: toMoneyString(a.newRent),
        reason: a.reason,
        createdAt: a.createdAt.toISOString(),
      }),
    );

    const depositSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
      (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
    );

    const depositTransactionsDto: DepositTransactionDto[] =
      lease.depositTransactions.map((dt) => ({
        id: dt.id,
        leaseId: dt.leaseId,
        tenantId: dt.tenantId,
        type: dt.type as DepositTransactionType,
        amount: toMoneyString(dt.amount),
        currency: (dt.currency as SupportedCurrency) || DEFAULT_CURRENCY,
        transactionDate: toIsoDateString(dt.transactionDate),
        paymentMethod: (dt.paymentMethod as PaymentMethod | null) ?? null,
        referenceNumber: dt.referenceNumber,
        reason: dt.reason,
        attachmentId: dt.attachmentId,
        status: dt.status as TransactionStatus,
        reversedAt: dt.reversedAt ? dt.reversedAt.toISOString() : null,
        reversalReason: dt.reversalReason,
        createdAt: dt.createdAt.toISOString(),
      }));

    return {
      ...baseDto,
      contractAttachment: contractAttachmentDto,
      rentSchedules: rentSchedulesDto,
      rentAmendments: rentAmendmentsDto,
      depositSummary,
      depositTransactions: depositTransactionsDto,
    };
  }

  async update(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: UpdateLeaseDto,
  ): Promise<LeaseDetailDto> {
    const existing = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Lease not found');
    }

    const hasContractTermMutation =
      dto.tenantId !== undefined ||
      dto.startDate !== undefined ||
      dto.endDate !== undefined ||
      dto.monthlyRent !== undefined ||
      dto.dueDay !== undefined ||
      dto.securityDeposit !== undefined;

    if (existing.status !== 'DRAFT' && hasContractTermMutation) {
      throw new ConflictException(
        'Contractual rent and dates cannot be overwritten directly on a non-draft lease. Use the Rent Amendment or Termination workflow to preserve historical records.',
      );
    }

    if (dto.contractAttachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.contractAttachmentId,
      );
    }

    if (dto.tenantId) {
      const tenant = await this.prisma.tenant.findFirst({
        where: { id: dto.tenantId, ownerId },
      });
      if (!tenant) {
        throw new NotFoundException('Tenant not found');
      }
    }

    const nextStart = dto.startDate
      ? parseIsoDateToUtcMidnight(dto.startDate)
      : existing.startDate;
    const nextEnd = dto.endDate
      ? parseIsoDateToUtcMidnight(dto.endDate)
      : existing.endDate;
    if (nextEnd.getTime() < nextStart.getTime()) {
      throw new BadRequestException(
        'Lease endDate must be on or after startDate',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.lease.update({
        where: { id: leaseId },
        data: {
          ...(dto.tenantId !== undefined ? { tenantId: dto.tenantId } : {}),
          ...(dto.startDate !== undefined ? { startDate: nextStart } : {}),
          ...(dto.endDate !== undefined ? { endDate: nextEnd } : {}),
          ...(dto.monthlyRent !== undefined
            ? { monthlyRent: new Prisma.Decimal(dto.monthlyRent) }
            : {}),
          ...(dto.dueDay !== undefined ? { dueDay: dto.dueDay } : {}),
          ...(dto.securityDeposit !== undefined
            ? { securityDeposit: new Prisma.Decimal(dto.securityDeposit) }
            : {}),
          ...(dto.contractAttachmentId !== undefined
            ? { contractAttachmentId: dto.contractAttachmentId }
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
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            monthlyRent: existing.monthlyRent.toFixed(2),
            contractAttachmentId: existing.contractAttachmentId,
          },
          afterSnapshot: {
            ...(dto.monthlyRent !== undefined
              ? { monthlyRent: dto.monthlyRent.toFixed(2) }
              : {}),
            ...(dto.contractAttachmentId !== undefined
              ? { contractAttachmentId: dto.contractAttachmentId }
              : {}),
          },
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async activate(
    ownerId: string,
    timezone: string,
    leaseId: string,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        property: { select: { status: true } },
        unit: { select: { administrativeStatus: true } },
      },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    if (lease.status !== 'DRAFT') {
      throw new ConflictException('Only DRAFT leases can be activated');
    }
    if (lease.property.status === 'ARCHIVED') {
      throw new ConflictException(
        'Cannot activate a lease under an archived property',
      );
    }
    if (lease.unit.administrativeStatus === 'ARCHIVED') {
      throw new ConflictException('Cannot activate a lease on an archived unit');
    }

    await this.assertNoOverlappingActiveLease(
      ownerId,
      lease.unitId,
      lease.startDate,
      lease.endDate,
      lease.id,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.lease.update({
        where: { id: leaseId },
        data: { status: 'ACTIVE' },
      });

      await this.rentSchedulesService.generateForLease(ownerId, leaseId, tx);

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.ACTIVATE,
          beforeSnapshot: { status: 'DRAFT' },
          afterSnapshot: { status: 'ACTIVE' },
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async expire(
    ownerId: string,
    timezone: string,
    leaseId: string,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    if (lease.status !== 'ACTIVE') {
      throw new ConflictException('Only ACTIVE leases can be marked EXPIRED');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    const endIso = toIsoDateString(lease.endDate);
    if (todayIso < endIso) {
      throw new BadRequestException(
        `Lease endDate (${endIso}) has not passed yet. Use early termination instead.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.lease.update({
        where: { id: leaseId },
        data: { status: 'EXPIRED' },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.UPDATE,
          beforeSnapshot: { status: 'ACTIVE' },
          afterSnapshot: { status: 'EXPIRED' },
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async terminate(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: TerminateLeaseDto,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        rentSchedules: {
          include: {
            allocations: {
              select: {
                amount: true,
                isReversed: true,
                payment: { select: { status: true } },
              },
            },
          },
        },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    if (lease.status !== 'ACTIVE') {
      throw new ConflictException('Only ACTIVE leases can be terminated');
    }

    const terminatedDate = parseIsoDateToUtcMidnight(dto.terminatedAt);
    if (
      terminatedDate.getTime() < lease.startDate.getTime() ||
      terminatedDate.getTime() > lease.endDate.getTime()
    ) {
      throw new BadRequestException(
        'terminatedAt must fall within the lease startDate and endDate',
      );
    }

    const futureSchedules = lease.rentSchedules.filter(
      (s) =>
        !s.isVoided && toIsoDateString(s.periodStart) > dto.terminatedAt,
    );

    const hasAllocatedPostTerminationSchedule = futureSchedules.some((s) =>
      s.allocations.some(
        (a) => !a.isReversed && a.payment.status === 'POSTED',
      ),
    );

    if (hasAllocatedPostTerminationSchedule) {
      throw new ConflictException(
        'One or more schedules starting after the termination date already have allocated payments. Reverse or reallocate those payments before terminating.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.lease.update({
        where: { id: leaseId },
        data: {
          status: 'TERMINATED',
          terminatedAt: terminatedDate,
          terminationReason: dto.reason.trim(),
        },
      });

      if (futureSchedules.length > 0) {
        await tx.rentSchedule.updateMany({
          where: {
            id: { in: futureSchedules.map((s) => s.id) },
            ownerId,
          },
          data: {
            isVoided: true,
            voidedAt: new Date(),
            voidReason: `Voided upon early lease termination (${dto.terminatedAt}): ${dto.reason.trim()}`,
          },
        });
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.TERMINATE,
          beforeSnapshot: { status: 'ACTIVE', terminatedAt: null },
          afterSnapshot: {
            status: 'TERMINATED',
            terminatedAt: dto.terminatedAt,
            voidedFutureSchedulesCount: futureSchedules.length,
          },
          reason: dto.reason.trim(),
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async amendRent(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: AmendLeaseRentDto,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        rentSchedules: {
          where: { isVoided: false },
          include: {
            allocations: {
              select: {
                amount: true,
                isReversed: true,
                payment: { select: { status: true } },
              },
            },
          },
          orderBy: { periodStart: 'asc' },
        },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }
    if (lease.status !== 'ACTIVE') {
      throw new ConflictException(
        'Rent amendments can only be applied to ACTIVE leases',
      );
    }

    const effectiveDate = parseIsoDateToUtcMidnight(
      dto.effectiveFromPeriodStart,
    );
    if (
      effectiveDate.getTime() < lease.startDate.getTime() ||
      effectiveDate.getTime() > lease.endDate.getTime()
    ) {
      throw new BadRequestException(
        'effectiveFromPeriodStart must fall within the lease term',
      );
    }

    const newRentDecimal = new Prisma.Decimal(dto.newRent);
    if (newRentDecimal.equals(lease.monthlyRent)) {
      throw new BadRequestException(
        'newRent must differ from the current monthly rent',
      );
    }

    const affectedSchedules = lease.rentSchedules.filter(
      (s) => toIsoDateString(s.periodStart) >= dto.effectiveFromPeriodStart,
    );
    if (affectedSchedules.length === 0) {
      throw new BadRequestException(
        'No future rent schedules exist on or after effectiveFromPeriodStart',
      );
    }

    const hasAllocatedScheduleInWindow = affectedSchedules.some((s) =>
      s.allocations.some(
        (a) => !a.isReversed && a.payment.status === 'POSTED',
      ),
    );
    if (hasAllocatedScheduleInWindow) {
      throw new ConflictException(
        'Cannot amend rent across schedules that already have allocated payments. Choose a later effectiveFromPeriodStart to preserve settled historical schedules.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.rentAmendment.create({
        data: {
          ownerId,
          leaseId: lease.id,
          effectiveFromPeriodStart: effectiveDate,
          previousRent: lease.monthlyRent,
          newRent: newRentDecimal,
          reason: dto.reason.trim(),
          createdByUserId: ownerId,
        },
      });

      await tx.lease.update({
        where: { id: lease.id },
        data: { monthlyRent: newRentDecimal },
      });

      await tx.rentSchedule.updateMany({
        where: {
          id: { in: affectedSchedules.map((s) => s.id) },
          ownerId,
        },
        data: {
          amountDue: newRentDecimal,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: lease.id,
          action: AuditAction.AMEND_RENT,
          beforeSnapshot: {
            monthlyRent: lease.monthlyRent.toFixed(2),
          },
          afterSnapshot: {
            monthlyRent: newRentDecimal.toFixed(2),
            effectiveFromPeriodStart: dto.effectiveFromPeriodStart,
            updatedFutureSchedulesCount: affectedSchedules.length,
          },
          reason: dto.reason.trim(),
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async recordDepositTransaction(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: CreateDepositTransactionDto,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: { depositTransactions: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    if (dto.attachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.attachmentId,
      );
    }

    const currentSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
    );
    const amountDecimal = new Decimal(dto.amount);

    if (dto.type === 'DEDUCTION' || dto.type === 'REFUND') {
      const held = new Decimal(currentSummary.heldBalance);
      if (amountDecimal.gt(held)) {
        throw new ConflictException(
          `Deposit ${dto.type.toLowerCase()} (${amountDecimal.toFixed(2)}) cannot exceed currently held deposit balance (${held.toFixed(2)})`,
        );
      }
    }

    const txDate = parseIsoDateToUtcMidnight(dto.transactionDate);

    await this.prisma.$transaction(async (tx) => {
      const created = await tx.depositTransaction.create({
        data: {
          ownerId,
          leaseId: lease.id,
          tenantId: lease.tenantId,
          type: dto.type,
          amount: new Prisma.Decimal(dto.amount),
          currency: lease.currency,
          transactionDate: txDate,
          paymentMethod: dto.paymentMethod ?? null,
          referenceNumber:
            dto.referenceNumber && dto.referenceNumber.trim().length > 0
              ? dto.referenceNumber.trim()
              : null,
          reason:
            dto.reason && dto.reason.trim().length > 0
              ? dto.reason.trim()
              : null,
          attachmentId: dto.attachmentId ?? null,
          status: 'POSTED',
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'DEPOSIT_TRANSACTION',
          entityId: created.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            leaseId: lease.id,
            type: created.type,
            amount: created.amount.toFixed(2),
            transactionDate: dto.transactionDate,
          },
          reason: created.reason,
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async reverseDepositTransaction(
    ownerId: string,
    timezone: string,
    leaseId: string,
    depositId: string,
    dto: ReverseDepositTransactionDto,
  ): Promise<LeaseDetailDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: { depositTransactions: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const target = lease.depositTransactions.find((d) => d.id === depositId);
    if (!target) {
      throw new NotFoundException('Deposit transaction not found');
    }
    if (target.status === 'REVERSED') {
      throw new ConflictException('Deposit transaction is already reversed');
    }

    // Ensure reversing a COLLECTION does not leave held deposit balance negative
    if (target.type === 'COLLECTION') {
      const remainingEntries = lease.depositTransactions.filter(
        (d) => d.id !== depositId && d.status === 'POSTED',
      );
      let remainingCollected = ZERO_DECIMAL;
      let remainingOutflows = ZERO_DECIMAL;
      for (const item of remainingEntries) {
        if (item.type === 'COLLECTION') {
          remainingCollected = remainingCollected.plus(item.amount.toFixed(2));
        } else {
          remainingOutflows = remainingOutflows.plus(item.amount.toFixed(2));
        }
      }
      if (remainingCollected.lt(remainingOutflows)) {
        throw new ConflictException(
          'Cannot reverse deposit collection while deductions or refunds depend on it',
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.depositTransaction.update({
        where: { id: depositId },
        data: {
          status: 'REVERSED',
          reversedAt: new Date(),
          reversedByUserId: ownerId,
          reversalReason: dto.reason.trim(),
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'DEPOSIT_TRANSACTION',
          entityId: depositId,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            status: 'POSTED',
            type: target.type,
            amount: target.amount.toFixed(2),
          },
          afterSnapshot: {
            status: 'REVERSED',
            reversalReason: dto.reason.trim(),
          },
          reason: dto.reason.trim(),
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  private async assertNoOverlappingActiveLease(
    ownerId: string,
    unitId: string,
    startDate: Date,
    endDate: Date,
    excludeLeaseId?: string,
  ): Promise<void> {
    const overlapping = await this.prisma.lease.findFirst({
      where: {
        ownerId,
        unitId,
        status: 'ACTIVE',
        ...(excludeLeaseId ? { id: { not: excludeLeaseId } } : {}),
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true, startDate: true, endDate: true },
    });

    if (overlapping) {
      throw new ConflictException(
        `An active lease (${toIsoDateString(overlapping.startDate)} to ${toIsoDateString(overlapping.endDate)}) already overlaps this period for the selected unit`,
      );
    }
  }
}
