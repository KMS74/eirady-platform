import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  DEFAULT_ESCALATION_INTERVAL_MONTHS,
  RentEscalationType,
  RentRoundingMode,
  computeEscalationTimeline,
  type DeleteLeaseResponseDto,
  type DepositTransactionDto,
  type DepositTransactionType,
  type LeaseDetailDto,
  type LeaseDto,
  type LeasePolicyDto,
  type LeaseStatus,
  type PaginatedResponse,
  type PaymentMethod,
  type RentAmendmentDto,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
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
import { EntitlementsService } from '../billing/entitlements.service';
import { buildMonthlyScheduleSpecs } from '../rent-schedules/domain/rent-schedule-engine';
import {
  RentSchedulesService,
  type ScheduleRecordWithRelations,
} from '../rent-schedules/rent-schedules.service';
import { calculateDepositSummary } from './domain/deposit-calculator';
import {
  classifyLeaseUpdate,
  evaluateLeaseDeletion,
  planEndDateExtension,
  resolveLeaseEditMode,
  type LeaseActivityDeps,
  type LeaseChangeSet,
} from './domain/lease-mutation-policy';
import type { CreateLeaseDto } from './dto/create-lease.dto';
import type {
  AmendLeaseRentDto,
  CreateDepositTransactionDto,
  DeleteLeaseDto,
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
  escalationType: string;
  escalationValue: Prisma.Decimal | null;
  escalationIntervalMonths: number;
  escalationRounding: string;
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
    private readonly entitlementsService: EntitlementsService,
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
      escalationType: lease.escalationType as RentEscalationTypeValue,
      escalationValue: lease.escalationValue
        ? toMoneyString(lease.escalationValue)
        : null,
      escalationIntervalMonths: lease.escalationIntervalMonths,
      escalationRounding: lease.escalationRounding as RentRoundingModeValue,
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

  private normalizeAndValidateEscalation(input: {
    escalationType?: RentEscalationTypeValue;
    escalationValue?: number | null;
    escalationIntervalMonths?: number;
    escalationRounding?: RentRoundingModeValue;
  }): {
    escalationType: RentEscalationTypeValue;
    escalationValue: Prisma.Decimal | null;
    escalationIntervalMonths: number;
    escalationRounding: RentRoundingModeValue;
  } {
    const escalationType = input.escalationType ?? RentEscalationType.NONE;
    const escalationIntervalMonths =
      input.escalationIntervalMonths ?? DEFAULT_ESCALATION_INTERVAL_MONTHS;
    const escalationRounding =
      input.escalationRounding ?? RentRoundingMode.NEAREST_1;

    if (
      !Number.isInteger(escalationIntervalMonths) ||
      escalationIntervalMonths < 1 ||
      escalationIntervalMonths > 60
    ) {
      throw new BadRequestException(
        'escalationIntervalMonths must be an integer between 1 and 60',
      );
    }

    if (escalationType === RentEscalationType.NONE) {
      return {
        escalationType,
        escalationValue: null,
        escalationIntervalMonths,
        escalationRounding,
      };
    }

    if (
      input.escalationValue === undefined ||
      input.escalationValue === null ||
      !Number.isFinite(input.escalationValue) ||
      input.escalationValue <= 0
    ) {
      throw new BadRequestException(
        'escalationValue must be a positive number when rent escalation is enabled',
      );
    }

    if (
      escalationType === RentEscalationType.PERCENT &&
      input.escalationValue > 100
    ) {
      throw new BadRequestException(
        'Percentage rent escalation cannot exceed 100%',
      );
    }

    return {
      escalationType,
      escalationValue: new Prisma.Decimal(input.escalationValue),
      escalationIntervalMonths,
      escalationRounding,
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

    const escalation = this.normalizeAndValidateEscalation({
      escalationType: dto.escalationType,
      escalationValue: dto.escalationValue,
      escalationIntervalMonths: dto.escalationIntervalMonths,
      escalationRounding: dto.escalationRounding,
    });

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
    }

    const createdId = await this.prisma.$transaction(async (tx) => {
      await this.entitlementsService.assertPortfolioWithinCapsForNewLease(
        ownerId,
        tx,
      );

      if (desiredStatus === 'ACTIVE') {
        await this.lockUnitRowOrThrow(tx, ownerId, dto.unitId);
        await this.assertNoOverlappingActiveLease(
          ownerId,
          dto.unitId,
          startDate,
          endDate,
          undefined,
          tx,
        );
      }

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
          escalationType: escalation.escalationType,
          escalationValue: escalation.escalationValue,
          escalationIntervalMonths: escalation.escalationIntervalMonths,
          escalationRounding: escalation.escalationRounding,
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
            escalationType: lease.escalationType,
            escalationValue: lease.escalationValue
              ? lease.escalationValue.toFixed(2)
              : null,
            escalationIntervalMonths: lease.escalationIntervalMonths,
            escalationRounding: lease.escalationRounding,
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
        sourceInspectionId: dt.sourceInspectionId,
        status: dt.status as TransactionStatus,
        reversedAt: dt.reversedAt ? dt.reversedAt.toISOString() : null,
        reversalReason: dt.reversalReason,
        createdAt: dt.createdAt.toISOString(),
      }));

    const activityDeps = await this.loadActivityDeps(
      this.prisma,
      ownerId,
      lease.id,
      lease.securityDeposit,
      lease.depositTransactions,
    );
    const deleteCheck = evaluateLeaseDeletion(
      lease.status as LeaseStatus,
      activityDeps,
    );
    const editCaps = resolveLeaseEditMode(
      lease.status as LeaseStatus,
      activityDeps,
    );
    const policy: LeasePolicyDto = {
      canDelete: deleteCheck.allowed,
      deleteBlockedReason: deleteCheck.allowed ? null : deleteCheck.message,
      editMode: editCaps.editMode,
      termsLockedReason: editCaps.termsLockedReason,
      canChangeTenant: editCaps.canChangeTenant,
      minSecurityDeposit: activityDeps.heldDepositBalance,
      scheduleCount: activityDeps.scheduleCount,
    };

    const chronologicalAmendments = [...lease.rentAmendments].reverse();
    const earliestAmendment = chronologicalAmendments[0];
    const baseMonthlyRent = earliestAmendment
      ? earliestAmendment.previousRent.toFixed(2)
      : lease.monthlyRent.toFixed(2);
    const contractEndIso = toIsoDateString(lease.endDate);
    const effectiveEndIso =
      lease.terminatedAt &&
      toIsoDateString(lease.terminatedAt) < contractEndIso
        ? toIsoDateString(lease.terminatedAt)
        : contractEndIso;

    const escalationSummary = computeEscalationTimeline({
      startDateIso: toIsoDateString(lease.startDate),
      endDateIso: effectiveEndIso,
      baseMonthlyRent,
      escalation: {
        type: lease.escalationType as RentEscalationTypeValue,
        value: lease.escalationValue ? lease.escalationValue.toFixed(2) : null,
        intervalMonths: lease.escalationIntervalMonths,
        rounding: lease.escalationRounding as RentRoundingModeValue,
      },
      amendments: chronologicalAmendments.map((a) => ({
        effectiveFromPeriodStartIso: toIsoDateString(
          a.effectiveFromPeriodStart,
        ),
        newRent: a.newRent.toFixed(2),
      })),
      todayIso,
    });

    return {
      ...baseDto,
      contractAttachment: contractAttachmentDto,
      rentSchedules: rentSchedulesDto,
      rentAmendments: rentAmendmentsDto,
      escalationSummary,
      depositSummary,
      depositTransactions: depositTransactionsDto,
      policy,
    };
  }

  async update(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: UpdateLeaseDto,
  ): Promise<LeaseDetailDto> {
    if (dto.contractAttachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.contractAttachmentId,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Lock the lease row first to serialize concurrent payments / mutations
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM "leases"
        WHERE id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new NotFoundException('Lease not found');
      }

      const existing = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: {
          depositTransactions: {
            select: { type: true, amount: true, status: true },
          },
          rentAmendments: {
            orderBy: { effectiveFromPeriodStart: 'asc' },
          },
          rentSchedules: {
            select: {
              id: true,
              periodStart: true,
              periodEnd: true,
              dueDate: true,
            },
          },
        },
      });
      if (!existing) {
        throw new NotFoundException('Lease not found');
      }

      const currentStartIso = toIsoDateString(existing.startDate);
      const currentEndIso = toIsoDateString(existing.endDate);
      const currentRentStr = existing.monthlyRent.toFixed(2);
      const currentDepositStr = existing.securityDeposit.toFixed(2);
      const currentEscalationValStr = existing.escalationValue
        ? existing.escalationValue.toFixed(2)
        : null;
      const normalizedNotes =
        dto.notes !== undefined
          ? dto.notes && dto.notes.trim().length > 0
            ? dto.notes.trim()
            : null
          : undefined;

      // Build diff-only change set so sending unchanged fields never trips policy locks
      const changes: LeaseChangeSet = {};
      if (dto.propertyId !== undefined && dto.propertyId !== existing.propertyId) {
        changes.propertyId = dto.propertyId;
      }
      if (dto.unitId !== undefined && dto.unitId !== existing.unitId) {
        changes.unitId = dto.unitId;
      }
      if (dto.tenantId !== undefined && dto.tenantId !== existing.tenantId) {
        changes.tenantId = dto.tenantId;
      }
      if (dto.startDate !== undefined && dto.startDate !== currentStartIso) {
        changes.startDate = dto.startDate;
      }
      if (dto.endDate !== undefined && dto.endDate !== currentEndIso) {
        changes.endDate = dto.endDate;
      }
      if (
        dto.monthlyRent !== undefined &&
        new Decimal(dto.monthlyRent).toFixed(2) !== currentRentStr
      ) {
        changes.monthlyRent = dto.monthlyRent;
      }
      if (dto.dueDay !== undefined && dto.dueDay !== existing.dueDay) {
        changes.dueDay = dto.dueDay;
      }
      if (
        dto.securityDeposit !== undefined &&
        new Decimal(dto.securityDeposit).toFixed(2) !== currentDepositStr
      ) {
        changes.securityDeposit = dto.securityDeposit;
      }
      if (
        dto.escalationType !== undefined &&
        dto.escalationType !== existing.escalationType
      ) {
        changes.escalationType = dto.escalationType;
      }
      const nextEscalationTypeCandidate =
        changes.escalationType ??
        (existing.escalationType as RentEscalationTypeValue);
      if (nextEscalationTypeCandidate === RentEscalationType.NONE) {
        if (currentEscalationValStr !== null) {
          changes.escalationValue = null;
        }
      } else if (dto.escalationValue !== undefined) {
        const nextEscValStr =
          dto.escalationValue === null
            ? null
            : new Decimal(dto.escalationValue).toFixed(2);
        if (nextEscValStr !== currentEscalationValStr) {
          changes.escalationValue = dto.escalationValue;
        }
      }
      if (
        dto.escalationIntervalMonths !== undefined &&
        dto.escalationIntervalMonths !== existing.escalationIntervalMonths
      ) {
        changes.escalationIntervalMonths = dto.escalationIntervalMonths;
      }
      if (
        dto.escalationRounding !== undefined &&
        dto.escalationRounding !== existing.escalationRounding
      ) {
        changes.escalationRounding = dto.escalationRounding;
      }
      if (
        dto.contractAttachmentId !== undefined &&
        dto.contractAttachmentId !== existing.contractAttachmentId
      ) {
        changes.contractAttachmentId = dto.contractAttachmentId;
      }
      if (normalizedNotes !== undefined && normalizedNotes !== existing.notes) {
        changes.notes = normalizedNotes;
      }

      const hasEscalationMutation =
        changes.escalationType !== undefined ||
        changes.escalationValue !== undefined ||
        changes.escalationIntervalMonths !== undefined ||
        changes.escalationRounding !== undefined;
      const validatedEscalation = hasEscalationMutation
        ? this.normalizeAndValidateEscalation({
            escalationType: nextEscalationTypeCandidate,
            escalationValue:
              changes.escalationValue !== undefined
                ? changes.escalationValue
                : existing.escalationValue
                  ? Number(existing.escalationValue.toFixed(2))
                  : null,
            escalationIntervalMonths:
              changes.escalationIntervalMonths ??
              existing.escalationIntervalMonths,
            escalationRounding:
              changes.escalationRounding ??
              (existing.escalationRounding as RentRoundingModeValue),
          })
        : null;

      const deps = await this.loadActivityDeps(
        tx,
        ownerId,
        leaseId,
        existing.securityDeposit,
        existing.depositTransactions,
      );

      const classification = classifyLeaseUpdate({
        status: existing.status as LeaseStatus,
        current: { endDateIso: currentEndIso },
        changes,
        deps,
        reason: dto.reason,
      });

      if (!classification.allowed) {
        if (classification.code === 'REASON_REQUIRED') {
          throw new BadRequestException(classification.message);
        }
        throw new ConflictException(classification.message);
      }

      const nextPropertyId = changes.propertyId ?? existing.propertyId;
      const nextUnitId = changes.unitId ?? existing.unitId;
      const nextTenantId = changes.tenantId ?? existing.tenantId;
      const nextStartIso = changes.startDate ?? currentStartIso;
      const nextEndIso = changes.endDate ?? currentEndIso;
      const nextStart = parseIsoDateToUtcMidnight(nextStartIso);
      const nextEnd = parseIsoDateToUtcMidnight(nextEndIso);

      if (nextEnd.getTime() < nextStart.getTime()) {
        throw new BadRequestException(
          'Lease endDate must be on or after startDate',
        );
      }

      // Validate foreign entities when changed
      if (changes.propertyId !== undefined || changes.unitId !== undefined) {
        const [property, unit] = await Promise.all([
          tx.property.findFirst({
            where: { id: nextPropertyId, ownerId },
          }),
          tx.unit.findFirst({
            where: { id: nextUnitId, propertyId: nextPropertyId, ownerId },
          }),
        ]);
        if (!property) {
          throw new NotFoundException('Property not found');
        }
        if (!unit) {
          throw new NotFoundException(
            'Unit not found under the selected property',
          );
        }
        if (property.status === 'ARCHIVED') {
          throw new ConflictException(
            'Cannot assign a lease to an archived property',
          );
        }
        if (unit.administrativeStatus === 'ARCHIVED') {
          throw new ConflictException(
            'Cannot assign a lease to an archived unit',
          );
        }
      }

      if (changes.tenantId !== undefined) {
        const tenant = await tx.tenant.findFirst({
          where: { id: nextTenantId, ownerId },
        });
        if (!tenant) {
          throw new NotFoundException('Tenant not found');
        }
      }

      let regeneratedSchedulesCount: number | undefined;
      let addedSchedulesCount: number | undefined;

      if (
        classification.kind === 'ACTIVE_TERM_CORRECTION' ||
        classification.kind === 'ACTIVE_EXTENSION'
      ) {
        if (changes.startDate !== undefined || changes.endDate !== undefined) {
          await this.assertNoOverlappingActiveLease(
            ownerId,
            nextUnitId,
            nextStart,
            nextEnd,
            leaseId,
            tx,
          );
        }
      }

      if (classification.kind === 'ACTIVE_TERM_CORRECTION') {
        await tx.rentSchedule.deleteMany({
          where: { leaseId, ownerId },
        });
      }

      await tx.lease.update({
        where: { id: leaseId },
        data: {
          ...(changes.propertyId !== undefined
            ? { propertyId: changes.propertyId }
            : {}),
          ...(changes.unitId !== undefined ? { unitId: changes.unitId } : {}),
          ...(changes.tenantId !== undefined
            ? { tenantId: changes.tenantId }
            : {}),
          ...(changes.startDate !== undefined ? { startDate: nextStart } : {}),
          ...(changes.endDate !== undefined ? { endDate: nextEnd } : {}),
          ...(changes.monthlyRent !== undefined
            ? { monthlyRent: new Prisma.Decimal(changes.monthlyRent) }
            : {}),
          ...(changes.dueDay !== undefined ? { dueDay: changes.dueDay } : {}),
          ...(changes.securityDeposit !== undefined
            ? { securityDeposit: new Prisma.Decimal(changes.securityDeposit) }
            : {}),
          ...(validatedEscalation
            ? {
                escalationType: validatedEscalation.escalationType,
                escalationValue: validatedEscalation.escalationValue,
                escalationIntervalMonths:
                  validatedEscalation.escalationIntervalMonths,
                escalationRounding: validatedEscalation.escalationRounding,
              }
            : {}),
          ...(changes.contractAttachmentId !== undefined
            ? { contractAttachmentId: changes.contractAttachmentId }
            : {}),
          ...(changes.notes !== undefined ? { notes: changes.notes } : {}),
        },
      });

      if (classification.kind === 'ACTIVE_TERM_CORRECTION') {
        const generated = await this.rentSchedulesService.generateForLease(
          ownerId,
          leaseId,
          tx,
        );
        regeneratedSchedulesCount = generated.createdCount;
      } else if (classification.kind === 'ACTIVE_EXTENSION') {
        const firstAmendment = existing.rentAmendments[0];
        const baseMonthlyRent = firstAmendment
          ? firstAmendment.previousRent.toFixed(2)
          : existing.monthlyRent.toFixed(2);
        const amendmentWindows = existing.rentAmendments.map((a) => ({
          effectiveFromPeriodStartIso: toIsoDateString(
            a.effectiveFromPeriodStart,
          ),
          newRent: a.newRent.toFixed(2),
        }));

        const escalationRule = {
          type: existing.escalationType as RentEscalationTypeValue,
          value: existing.escalationValue
            ? existing.escalationValue.toFixed(2)
            : null,
          intervalMonths: existing.escalationIntervalMonths,
          rounding: existing.escalationRounding as RentRoundingModeValue,
        };

        const oldSpecs = buildMonthlyScheduleSpecs({
          startDateIso: currentStartIso,
          endDateIso: currentEndIso,
          dueDay: existing.dueDay,
          baseMonthlyRent,
          escalation: escalationRule,
          amendments: amendmentWindows,
        });
        const newSpecs = buildMonthlyScheduleSpecs({
          startDateIso: currentStartIso,
          endDateIso: nextEndIso,
          dueDay: existing.dueDay,
          baseMonthlyRent,
          escalation: escalationRule,
          amendments: amendmentWindows,
        });

        const extensionPlan = planEndDateExtension({
          existingSchedules: existing.rentSchedules.map((s) => ({
            id: s.id,
            periodStartIso: toIsoDateString(s.periodStart),
            periodEndIso: toIsoDateString(s.periodEnd),
            dueDateIso: toIsoDateString(s.dueDate),
          })),
          oldSpecs,
          newSpecs,
        });

        for (const stretch of extensionPlan.stretchUpdates) {
          await tx.rentSchedule.update({
            where: { id: stretch.id },
            data: {
              periodEnd: stretch.periodEnd,
              ...(stretch.dueDate ? { dueDate: stretch.dueDate } : {}),
            },
          });
        }

        const generated = await this.rentSchedulesService.generateForLease(
          ownerId,
          leaseId,
          tx,
        );
        addedSchedulesCount = generated.createdCount;
      }

      const beforeSnapshot: Record<string, Prisma.InputJsonValue | null> = {};
      const afterSnapshot: Record<string, Prisma.InputJsonValue | null> = {
        updateKind: classification.kind,
      };
      if (changes.propertyId !== undefined) {
        beforeSnapshot.propertyId = existing.propertyId;
        afterSnapshot.propertyId = changes.propertyId;
      }
      if (changes.unitId !== undefined) {
        beforeSnapshot.unitId = existing.unitId;
        afterSnapshot.unitId = changes.unitId;
      }
      if (changes.tenantId !== undefined) {
        beforeSnapshot.tenantId = existing.tenantId;
        afterSnapshot.tenantId = changes.tenantId;
      }
      if (changes.startDate !== undefined) {
        beforeSnapshot.startDate = currentStartIso;
        afterSnapshot.startDate = changes.startDate;
      }
      if (changes.endDate !== undefined) {
        beforeSnapshot.endDate = currentEndIso;
        afterSnapshot.endDate = changes.endDate;
      }
      if (changes.monthlyRent !== undefined) {
        beforeSnapshot.monthlyRent = currentRentStr;
        afterSnapshot.monthlyRent = new Decimal(changes.monthlyRent).toFixed(2);
      }
      if (changes.dueDay !== undefined) {
        beforeSnapshot.dueDay = existing.dueDay;
        afterSnapshot.dueDay = changes.dueDay;
      }
      if (changes.securityDeposit !== undefined) {
        beforeSnapshot.securityDeposit = currentDepositStr;
        afterSnapshot.securityDeposit = new Decimal(
          changes.securityDeposit,
        ).toFixed(2);
      }
      if (validatedEscalation) {
        beforeSnapshot.escalationType = existing.escalationType;
        beforeSnapshot.escalationValue = currentEscalationValStr;
        beforeSnapshot.escalationIntervalMonths =
          existing.escalationIntervalMonths;
        beforeSnapshot.escalationRounding = existing.escalationRounding;
        afterSnapshot.escalationType = validatedEscalation.escalationType;
        afterSnapshot.escalationValue = validatedEscalation.escalationValue
          ? validatedEscalation.escalationValue.toFixed(2)
          : null;
        afterSnapshot.escalationIntervalMonths =
          validatedEscalation.escalationIntervalMonths;
        afterSnapshot.escalationRounding =
          validatedEscalation.escalationRounding;
      }
      if (changes.contractAttachmentId !== undefined) {
        beforeSnapshot.contractAttachmentId = existing.contractAttachmentId;
        afterSnapshot.contractAttachmentId = changes.contractAttachmentId;
      }
      if (changes.notes !== undefined) {
        beforeSnapshot.notes = existing.notes;
        afterSnapshot.notes = changes.notes;
      }
      if (regeneratedSchedulesCount !== undefined) {
        afterSnapshot.regeneratedSchedulesCount = regeneratedSchedulesCount;
      }
      if (addedSchedulesCount !== undefined) {
        afterSnapshot.addedSchedulesCount = addedSchedulesCount;
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.UPDATE,
          beforeSnapshot,
          afterSnapshot,
          reason: dto.reason?.trim() || undefined,
        },
        tx,
      );
    });

    return this.findOne(ownerId, timezone, leaseId);
  }

  async remove(
    ownerId: string,
    leaseId: string,
    dto: DeleteLeaseDto,
  ): Promise<DeleteLeaseResponseDto> {
    const trimmedReason = dto.reason.trim();

    const deletedSchedulesCount = await this.prisma.$transaction(async (tx) => {
      // Serialize against concurrent payments / schedule edits
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM "leases"
        WHERE id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new NotFoundException('Lease not found');
      }

      const existing = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: {
          depositTransactions: {
            select: { type: true, amount: true, status: true },
          },
        },
      });
      if (!existing) {
        throw new NotFoundException('Lease not found');
      }

      const deps = await this.loadActivityDeps(
        tx,
        ownerId,
        leaseId,
        existing.securityDeposit,
        existing.depositTransactions,
      );

      const eligibility = evaluateLeaseDeletion(
        existing.status as LeaseStatus,
        deps,
      );
      if (!eligibility.allowed) {
        throw new ConflictException(eligibility.message);
      }

      const deletedSchedules = await tx.rentSchedule.deleteMany({
        where: { leaseId, ownerId },
      });

      await tx.unitInspection.deleteMany({
        where: { leaseId, ownerId, status: 'DRAFT' },
      });

      await tx.lease.delete({
        where: { id: leaseId },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: leaseId,
          action: AuditAction.DELETE,
          beforeSnapshot: {
            propertyId: existing.propertyId,
            unitId: existing.unitId,
            tenantId: existing.tenantId,
            startDate: toIsoDateString(existing.startDate),
            endDate: toIsoDateString(existing.endDate),
            monthlyRent: existing.monthlyRent.toFixed(2),
            dueDay: existing.dueDay,
            securityDeposit: existing.securityDeposit.toFixed(2),
            currency: existing.currency,
            status: existing.status,
            contractAttachmentId: existing.contractAttachmentId,
            notes: existing.notes,
            deletedSchedulesCount: deletedSchedules.count,
          },
          reason: trimmedReason,
        },
        tx,
      );

      return deletedSchedules.count;
    });

    return {
      id: leaseId,
      deleted: true,
      deletedSchedulesCount,
    };
  }

  async activate(
    ownerId: string,
    timezone: string,
    leaseId: string,
  ): Promise<LeaseDetailDto> {
    await this.prisma.$transaction(async (tx) => {
      await this.entitlementsService.assertPortfolioWithinCapsForNewLease(
        ownerId,
        tx,
      );
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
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
        throw new ConflictException(
          'Cannot activate a lease on an archived unit',
        );
      }

      await this.lockUnitRowOrThrow(tx, ownerId, lease.unitId);
      await this.assertNoOverlappingActiveLease(
        ownerId,
        lease.unitId,
        lease.startDate,
        lease.endDate,
        lease.id,
        tx,
      );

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
    const todayIso = getTodayIsoInTimezone(timezone);

    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
      });
      if (!lease) {
        throw new NotFoundException('Lease not found');
      }
      if (lease.status !== 'ACTIVE') {
        throw new ConflictException('Only ACTIVE leases can be marked EXPIRED');
      }

      const endIso = toIsoDateString(lease.endDate);
      if (todayIso < endIso) {
        throw new BadRequestException(
          `Lease endDate (${endIso}) has not passed yet. Use early termination instead.`,
        );
      }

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
    const terminatedDate = parseIsoDateToUtcMidnight(dto.terminatedAt);

    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);
      await this.lockLeaseSchedules(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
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
    const effectiveDate = parseIsoDateToUtcMidnight(
      dto.effectiveFromPeriodStart,
    );
    const newRentDecimal = new Prisma.Decimal(dto.newRent);

    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);
      await this.lockLeaseSchedules(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: {
          rentAmendments: {
            orderBy: { effectiveFromPeriodStart: 'asc' },
          },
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

      if (
        effectiveDate.getTime() < lease.startDate.getTime() ||
        effectiveDate.getTime() > lease.endDate.getTime()
      ) {
        throw new BadRequestException(
          'effectiveFromPeriodStart must fall within the lease term',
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

      const effectiveCurrentRent = affectedSchedules[0]!.amountDue;
      if (
        newRentDecimal.equals(effectiveCurrentRent) &&
        newRentDecimal.equals(lease.monthlyRent)
      ) {
        throw new BadRequestException(
          'newRent must differ from the current monthly rent',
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

      // Recompute schedule amounts from the original base rent + all amendments (including this one) + escalation
      const firstAmendment = lease.rentAmendments[0];
      const baseMonthlyRent = firstAmendment
        ? firstAmendment.previousRent.toFixed(2)
        : lease.monthlyRent.toFixed(2);
      const recomputedSpecs = buildMonthlyScheduleSpecs({
        startDateIso: toIsoDateString(lease.startDate),
        endDateIso: toIsoDateString(lease.endDate),
        dueDay: lease.dueDay,
        baseMonthlyRent,
        escalation: {
          type: lease.escalationType as RentEscalationTypeValue,
          value: lease.escalationValue
            ? lease.escalationValue.toFixed(2)
            : null,
          intervalMonths: lease.escalationIntervalMonths,
          rounding: lease.escalationRounding as RentRoundingModeValue,
        },
        amendments: [
          ...lease.rentAmendments.map((a) => ({
            effectiveFromPeriodStartIso: toIsoDateString(
              a.effectiveFromPeriodStart,
            ),
            newRent: a.newRent.toFixed(2),
          })),
          {
            effectiveFromPeriodStartIso: dto.effectiveFromPeriodStart,
            newRent: newRentDecimal.toFixed(2),
          },
        ],
      });
      const specAmountByPeriodStart = new Map(
        recomputedSpecs.map((spec) => [spec.periodStartIso, spec.amountDue]),
      );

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

      // Group affected schedules by target amount to batch writes via updateMany
      const scheduleIdsByAmount = new Map<string, string[]>();
      for (const sched of affectedSchedules) {
        const periodKey = toIsoDateString(sched.periodStart);
        const targetAmountStr = (
          specAmountByPeriodStart.get(periodKey) ??
          new Decimal(newRentDecimal.toFixed(2))
        ).toFixed(2);
        const ids = scheduleIdsByAmount.get(targetAmountStr) ?? [];
        ids.push(sched.id);
        scheduleIdsByAmount.set(targetAmountStr, ids);
      }

      for (const [amountStr, ids] of scheduleIdsByAmount.entries()) {
        await tx.rentSchedule.updateMany({
          where: { id: { in: ids }, ownerId },
          data: {
            amountDue: new Prisma.Decimal(amountStr),
          },
        });
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'LEASE',
          entityId: lease.id,
          action: AuditAction.AMEND_RENT,
          beforeSnapshot: {
            monthlyRent: lease.monthlyRent.toFixed(2),
            effectivePeriodRent: effectiveCurrentRent.toFixed(2),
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

  async recordDepositDeductionInTransaction(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
    params: {
      amount: number;
      transactionDate: string;
      reason: string;
      sourceInspectionId?: string | null;
    },
  ): Promise<{ id: string }> {
    await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

    const lease = await tx.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: { depositTransactions: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const currentSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
    );
    const amountDecimal = new Decimal(params.amount);
    const held = new Decimal(currentSummary.heldBalance);
    if (amountDecimal.gt(held)) {
      throw new ConflictException(
        `Deposit deduction (${amountDecimal.toFixed(2)}) cannot exceed currently held deposit balance (${held.toFixed(2)})`,
      );
    }

    const txDate = parseIsoDateToUtcMidnight(params.transactionDate);
    const created = await tx.depositTransaction.create({
      data: {
        ownerId,
        leaseId: lease.id,
        tenantId: lease.tenantId,
        type: 'DEDUCTION',
        amount: new Prisma.Decimal(params.amount),
        currency: lease.currency,
        transactionDate: txDate,
        paymentMethod: null,
        referenceNumber: null,
        reason: params.reason.trim() || null,
        attachmentId: null,
        sourceInspectionId: params.sourceInspectionId ?? null,
        status: 'POSTED',
      },
      select: {
        id: true,
        type: true,
        amount: true,
        reason: true,
        sourceInspectionId: true,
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
          transactionDate: params.transactionDate,
          ...(created.sourceInspectionId
            ? { sourceInspectionId: created.sourceInspectionId }
            : {}),
        },
        reason: created.reason,
      },
      tx,
    );

    return { id: created.id };
  }

  async recordDepositTransaction(
    ownerId: string,
    timezone: string,
    leaseId: string,
    dto: CreateDepositTransactionDto,
  ): Promise<LeaseDetailDto> {
    if (dto.attachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.attachmentId,
      );
    }

    if (dto.sourceInspectionId && dto.type !== 'DEDUCTION') {
      throw new BadRequestException(
        'sourceInspectionId can only be linked to a security deposit DEDUCTION',
      );
    }

    const txDate = parseIsoDateToUtcMidnight(dto.transactionDate);

    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: { depositTransactions: true },
      });
      if (!lease) {
        throw new NotFoundException('Lease not found');
      }

      if (dto.sourceInspectionId) {
        const inspection = await tx.unitInspection.findFirst({
          where: {
            id: dto.sourceInspectionId,
            ownerId,
            leaseId: lease.id,
          },
          select: { id: true, type: true, status: true },
        });
        if (!inspection) {
          throw new NotFoundException(
            'Source inspection not found for this lease',
          );
        }
        if (
          inspection.type !== 'MOVE_OUT' ||
          inspection.status !== 'FINALIZED'
        ) {
          throw new ConflictException(
            'Security deposit deductions can only be linked to a FINALIZED MOVE_OUT inspection',
          );
        }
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
          sourceInspectionId: dto.sourceInspectionId ?? null,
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
            ...(created.sourceInspectionId
              ? { sourceInspectionId: created.sourceInspectionId }
              : {}),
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
    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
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
            remainingCollected = remainingCollected.plus(
              item.amount.toFixed(2),
            );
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

  private async lockLeaseRowOrThrow(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
  ): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "leases"
      WHERE id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
      FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new NotFoundException('Lease not found');
    }
  }

  private async lockUnitRowOrThrow(
    tx: Prisma.TransactionClient,
    ownerId: string,
    unitId: string,
  ): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "units"
      WHERE id = ${unitId}::uuid AND owner_id = ${ownerId}::uuid
      FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new NotFoundException('Unit not found');
    }
  }

  private async lockLeaseSchedules(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
  ): Promise<void> {
    await tx.$queryRaw`
      SELECT id
      FROM "rent_schedules"
      WHERE lease_id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
      ORDER BY due_date ASC, period_start ASC, id ASC
      FOR UPDATE
    `;
  }

  private async loadActivityDeps(
    client: Prisma.TransactionClient | PrismaService,
    ownerId: string,
    leaseId: string,
    agreedDeposit: Prisma.Decimal,
    depositTransactions: Array<{
      type: string;
      amount: Prisma.Decimal;
      status: string;
    }>,
  ): Promise<LeaseActivityDeps> {
    const [
      paymentsCount,
      rentAmendmentsCount,
      scheduleRows,
      finalizedInspectionsCount,
    ] = await Promise.all([
      client.payment.count({ where: { ownerId, leaseId } }),
      client.rentAmendment.count({ where: { ownerId, leaseId } }),
      client.rentSchedule.findMany({
        where: { ownerId, leaseId },
        select: { id: true },
      }),
      client.unitInspection.count({
        where: { ownerId, leaseId, status: 'FINALIZED' },
      }),
    ]);

    const scheduleIds = scheduleRows.map((s) => s.id);
    const scheduleAuditEntriesCount =
      scheduleIds.length > 0
        ? await client.auditLog.count({
            where: {
              ownerId,
              entityType: 'RENT_SCHEDULE',
              entityId: { in: scheduleIds },
            },
          })
        : 0;

    const depositSummary = calculateDepositSummary(
      agreedDeposit,
      depositTransactions,
    );

    return {
      paymentsCount,
      depositTransactionsCount: depositTransactions.length,
      rentAmendmentsCount,
      scheduleAuditEntriesCount,
      scheduleCount: scheduleIds.length,
      heldDepositBalance: depositSummary.heldBalance,
      finalizedInspectionsCount,
    };
  }

  private async assertNoOverlappingActiveLease(
    ownerId: string,
    unitId: string,
    startDate: Date,
    endDate: Date,
    excludeLeaseId?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    const overlapping = await client.lease.findFirst({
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
