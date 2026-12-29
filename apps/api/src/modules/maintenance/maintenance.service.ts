import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  CostBearer,
  mapMaintenanceCategoryToExpenseCategory,
  type AuditAction as AuditActionValue,
  type CostBearer as CostBearerValue,
  type DeleteMaintenanceResponseDto,
  type MaintenanceCategory as MaintenanceCategoryValue,
  type MaintenanceListSummaryDto,
  type MaintenancePhotoDto,
  type MaintenancePriority as MaintenancePriorityValue,
  type MaintenanceRequestDetailDto,
  type MaintenanceRequestSummaryDto,
  type MaintenanceStatus as MaintenanceStatusValue,
  type MaintenanceTimelineEntryDto,
  type PaginatedResponseWithSummary,
  type SupportedCurrency,
  type TransactionStatus,
} from '@eirady/shared';
import { AuditAction, Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '@/common/utils/date.utils.js';
import { toMoneyString } from '@/common/utils/decimal.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AttachmentsService } from '@/modules/attachments/attachments.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import { ExpensesService } from '@/modules/expenses/expenses.service.js';
import { calculateDepositSummary } from '@/modules/leases/domain/deposit-calculator.js';
import { LeasesService } from '@/modules/leases/leases.service.js';
import {
  evaluateMaintenanceDelete,
  evaluateMaintenanceMutation,
  evaluateMaintenanceResolution,
  evaluateMaintenanceStatusTransition,
} from './domain/maintenance-transition-policy.js';
import type {
  AttachMaintenancePhotoDto,
  CreateMaintenanceDto,
  ListMaintenanceQueryDto,
  ResolveMaintenanceDto,
  TransitionMaintenanceStatusDto,
  UpdateMaintenanceDto,
} from './dto/maintenance.dto.js';

interface MaintenancePhotoRow {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageBucket: string;
  storageKey: string;
  createdAt: Date;
}

interface MaintenanceRecord {
  id: string;
  ownerId: string;
  propertyId: string;
  unitId: string | null;
  leaseId: string | null;
  sourceInspectionItemId: string | null;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  costBearer: string;
  estimatedCost: Prisma.Decimal | null;
  actualCost: Prisma.Decimal | null;
  vendor: string | null;
  reportedAt: Date;
  resolvedAt: Date | null;
  resolutionNotes: string | null;
  expenseId: string | null;
  depositTransactionId: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: { name: string };
  unit: { unitNumber: string } | null;
  lease: {
    id: string;
    currency: string;
    securityDeposit: Prisma.Decimal;
    tenant: { fullName: string };
    depositTransactions: Array<{
      type: string;
      amount: Prisma.Decimal;
      status: string;
    }>;
  } | null;
  expense: { id: string; status: string } | null;
  depositTransaction: { id: string; status: string } | null;
  photos: MaintenancePhotoRow[];
}

const MAINTENANCE_INCLUDE = {
  property: { select: { name: true } },
  unit: { select: { unitNumber: true } },
  lease: {
    select: {
      id: true,
      currency: true,
      securityDeposit: true,
      tenant: { select: { fullName: true } },
      depositTransactions: {
        select: { type: true, amount: true, status: true },
      },
    },
  },
  expense: { select: { id: true, status: true } },
  depositTransaction: { select: { id: true, status: true } },
  photos: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      storageBucket: true,
      storageKey: true,
      createdAt: true,
    },
  },
};

function decimalOrNull(val: Prisma.Decimal | null): string | null {
  return val !== null ? toMoneyString(val) : null;
}

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
    private readonly expensesService: ExpensesService,
    private readonly leasesService: LeasesService,
  ) {}

  private toSummaryDto(row: MaintenanceRecord): MaintenanceRequestSummaryDto {
    return {
      id: row.id,
      propertyId: row.propertyId,
      propertyName: row.property.name,
      unitId: row.unitId,
      unitNumber: row.unit?.unitNumber ?? null,
      leaseId: row.leaseId,
      tenantName: row.lease?.tenant.fullName ?? null,
      sourceInspectionItemId: row.sourceInspectionItemId,
      title: row.title,
      description: row.description,
      category: row.category as MaintenanceCategoryValue,
      priority: row.priority as MaintenancePriorityValue,
      status: row.status as MaintenanceStatusValue,
      costBearer: row.costBearer as CostBearerValue,
      estimatedCost: decimalOrNull(row.estimatedCost),
      actualCost: decimalOrNull(row.actualCost),
      vendor: row.vendor,
      reportedAt: toIsoDateString(row.reportedAt),
      resolvedAt: row.resolvedAt ? toIsoDateString(row.resolvedAt) : null,
      resolutionNotes: row.resolutionNotes,
      expenseId: row.expenseId,
      expenseStatus: (row.expense?.status as TransactionStatus) ?? null,
      depositTransactionId: row.depositTransactionId,
      depositTransactionStatus:
        (row.depositTransaction?.status as TransactionStatus) ?? null,
      photosCount: row.photos.length,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async toDetailDto(
    ownerId: string,
    row: MaintenanceRecord,
  ): Promise<MaintenanceRequestDetailDto> {
    const photos: MaintenancePhotoDto[] = await Promise.all(
      row.photos.map(async (photo) => ({
        id: photo.id,
        originalName: photo.originalName,
        mimeType: photo.mimeType,
        sizeBytes: photo.sizeBytes,
        downloadUrl: await this.attachmentsService.getPresignedUrlForKey(
          photo.storageKey,
          photo.originalName,
          photo.mimeType,
          900,
          photo.storageBucket,
        ),
        createdAt: photo.createdAt.toISOString(),
      })),
    );

    const logs = await this.prisma.auditLog.findMany({
      where: { ownerId, entityType: 'MAINTENANCE', entityId: row.id },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        action: true,
        reason: true,
        beforeSnapshot: true,
        afterSnapshot: true,
        createdAt: true,
      },
    });

    const timeline: MaintenanceTimelineEntryDto[] = logs.map((log) => ({
      id: log.id,
      action: log.action as AuditActionValue,
      reason: log.reason,
      beforeSnapshot: (log.beforeSnapshot as Record<string, unknown> | null) ?? null,
      afterSnapshot: (log.afterSnapshot as Record<string, unknown> | null) ?? null,
      createdAt: log.createdAt.toISOString(),
    }));

    const leaseCurrency =
      (row.lease?.currency as SupportedCurrency) || DEFAULT_CURRENCY;
    const leaseHeldDepositBalance = row.lease
      ? calculateDepositSummary(
          row.lease.securityDeposit,
          row.lease.depositTransactions,
          leaseCurrency,
        ).heldBalance
      : null;

    return {
      ...this.toSummaryDto(row),
      leaseHeldDepositBalance,
      leaseCurrency,
      photos,
      timeline,
    };
  }

  async create(
    ownerId: string,
    timezone: string,
    dto: CreateMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const reportedAtIso = dto.reportedAt ?? getTodayIsoInTimezone(timezone);
    const reportedAt = parseIsoDateToUtcMidnight(reportedAtIso);

    const uniqueAttachmentIds = Array.from(new Set(dto.attachmentIds ?? []));
    for (const attachmentId of uniqueAttachmentIds) {
      const attachment = await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        attachmentId,
      );
      if (attachment.entityType !== 'MAINTENANCE') {
        throw new BadRequestException(
          'Attachment must be uploaded with entityType MAINTENANCE',
        );
      }
      if (!attachment.mimeType.startsWith('image/')) {
        throw new BadRequestException(
          'Only image attachments (JPEG, PNG, WEBP) can be linked as maintenance photos',
        );
      }
      if (attachment.maintenanceRequestId) {
        throw new ConflictException(
          'Attachment is already linked to another maintenance ticket',
        );
      }
    }

    const createdId = await this.prisma.$transaction(async (tx) => {
      const property = await tx.property.findFirst({
        where: { id: dto.propertyId, ownerId },
        select: { id: true },
      });
      if (!property) {
        throw new NotFoundException('Property not found');
      }

      let unitId: string | null = dto.unitId ?? null;
      if (unitId) {
        const unit = await tx.unit.findFirst({
          where: { id: unitId, propertyId: property.id, ownerId },
          select: { id: true },
        });
        if (!unit) {
          throw new NotFoundException('Unit not found under the selected property');
        }
      }

      let leaseId: string | null = dto.leaseId ?? null;
      if (leaseId) {
        const lease = await tx.lease.findFirst({
          where: { id: leaseId, ownerId },
          select: { id: true, propertyId: true, unitId: true },
        });
        if (!lease || lease.propertyId !== property.id) {
          throw new NotFoundException('Lease not found under the selected property');
        }
        if (unitId && lease.unitId !== unitId) {
          throw new BadRequestException('Selected lease does not belong to the selected unit');
        }
        unitId = unitId ?? lease.unitId;
      } else if (unitId) {
        const activeLease = await tx.lease.findFirst({
          where: { ownerId, unitId, status: 'ACTIVE' },
          orderBy: { startDate: 'desc' },
          select: { id: true },
        });
        leaseId = activeLease?.id ?? null;
      }

      const sourceInspectionItemId: string | null =
        dto.sourceInspectionItemId ?? null;
      if (sourceInspectionItemId) {
        const item = await tx.inspectionItem.findFirst({
          where: { id: sourceInspectionItemId, ownerId },
          include: {
            inspection: { select: { unitId: true, leaseId: true } },
          },
        });
        if (!item) {
          throw new NotFoundException('Source inspection item not found');
        }
        unitId = unitId ?? item.inspection.unitId;
        leaseId = leaseId ?? item.inspection.leaseId;
      }

      const ticket = await tx.maintenanceRequest.create({
        data: {
          ownerId,
          propertyId: property.id,
          unitId,
          leaseId,
          sourceInspectionItemId,
          title: dto.title.trim(),
          description:
            dto.description && dto.description.trim().length > 0
              ? dto.description.trim()
              : null,
          category: dto.category ?? MaintenanceCategory.OTHER,
          priority: dto.priority ?? MaintenancePriority.MEDIUM,
          status: MaintenanceStatus.OPEN,
          costBearer: dto.costBearer ?? CostBearer.UNDECIDED,
          estimatedCost:
            dto.estimatedCost !== undefined && dto.estimatedCost !== null
              ? new Prisma.Decimal(dto.estimatedCost)
              : null,
          vendor:
            dto.vendor && dto.vendor.trim().length > 0
              ? dto.vendor.trim()
              : null,
          reportedAt,
        },
      });

      if (uniqueAttachmentIds.length > 0) {
        await tx.attachment.updateMany({
          where: { id: { in: uniqueAttachmentIds }, ownerId },
          data: { maintenanceRequestId: ticket.id },
        });
      }

      // Optional flag: mark vacant unit as MAINTENANCE
      if (dto.markUnitMaintenance && unitId && !leaseId) {
        await tx.unit.updateMany({
          where: {
            id: unitId,
            ownerId,
            administrativeStatus: 'ACTIVE',
          },
          data: { administrativeStatus: 'MAINTENANCE' },
        });
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'MAINTENANCE',
          entityId: ticket.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            title: ticket.title,
            category: ticket.category,
            priority: ticket.priority,
            status: ticket.status,
            propertyId: ticket.propertyId,
            unitId: ticket.unitId,
            leaseId: ticket.leaseId,
            sourceInspectionItemId: ticket.sourceInspectionItemId,
          },
        },
        tx,
      );

      return ticket.id;
    });

    return this.findOne(ownerId, createdId);
  }

  async findAll(
    ownerId: string,
    query: ListMaintenanceQueryDto,
  ): Promise<
    PaginatedResponseWithSummary<
      MaintenanceRequestSummaryDto,
      MaintenanceListSummaryDto
    >
  > {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const baseWhere: Prisma.MaintenanceRequestWhereInput = {
      ownerId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.leaseId ? { leaseId: query.leaseId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.search?.trim()
        ? {
            OR: [
              { title: { contains: query.search.trim(), mode: 'insensitive' } },
              {
                description: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              { vendor: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const filteredWhere: Prisma.MaintenanceRequestWhereInput = {
      ...baseWhere,
      ...(query.status ? { status: query.status } : {}),
    };

    const [rows, total, summaryBuckets] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where: filteredWhere,
        include: MAINTENANCE_INCLUDE,
        orderBy: [{ reportedAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.maintenanceRequest.count({ where: filteredWhere }),
      this.prisma.maintenanceRequest.groupBy({
        by: ['status', 'priority'],
        where: baseWhere,
        _count: { _all: true },
        _sum: { actualCost: true },
      }),
    ]);

    let openCount = 0;
    let inProgressCount = 0;
    let urgentCount = 0;
    let resolvedCount = 0;
    let canceledCount = 0;
    let totalActualCost = new Decimal(0);

    for (const bucket of summaryBuckets) {
      const count = bucket._count._all;
      if (bucket.status === MaintenanceStatus.OPEN) {
        openCount += count;
      } else if (bucket.status === MaintenanceStatus.IN_PROGRESS) {
        inProgressCount += count;
      } else if (bucket.status === MaintenanceStatus.RESOLVED) {
        resolvedCount += count;
        if (bucket._sum.actualCost) {
          totalActualCost = totalActualCost.plus(
            bucket._sum.actualCost.toFixed(2),
          );
        }
      } else if (bucket.status === MaintenanceStatus.CANCELED) {
        canceledCount += count;
      }

      if (
        bucket.priority === MaintenancePriority.URGENT &&
        (bucket.status === MaintenanceStatus.OPEN ||
          bucket.status === MaintenanceStatus.IN_PROGRESS)
      ) {
        urgentCount += count;
      }
    }

    return {
      data: rows.map((row) => this.toSummaryDto(row)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        openCount,
        inProgressCount,
        urgentCount,
        resolvedCount,
        canceledCount,
        totalActualCost: totalActualCost.toFixed(2),
        currency: DEFAULT_CURRENCY,
      },
    };
  }

  async findOne(
    ownerId: string,
    id: string,
  ): Promise<MaintenanceRequestDetailDto> {
    const row = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
      include: MAINTENANCE_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException('Maintenance ticket not found');
    }
    return this.toDetailDto(ownerId, row);
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance ticket not found');
    }

    const policy = evaluateMaintenanceMutation(
      existing.status as MaintenanceStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const data: Prisma.MaintenanceRequestUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) {
      data.description =
        dto.description && dto.description.trim().length > 0
          ? dto.description.trim()
          : null;
    }
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.costBearer !== undefined) data.costBearer = dto.costBearer;
    if (dto.estimatedCost !== undefined) {
      data.estimatedCost =
        dto.estimatedCost === null
          ? null
          : new Prisma.Decimal(dto.estimatedCost);
    }
    if (dto.vendor !== undefined) {
      data.vendor =
        dto.vendor && dto.vendor.trim().length > 0 ? dto.vendor.trim() : null;
    }
    if (dto.reportedAt !== undefined) {
      data.reportedAt = parseIsoDateToUtcMidnight(dto.reportedAt);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.maintenanceRequest.update({
        where: { id: existing.id },
        data,
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'MAINTENANCE',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            title: existing.title,
            priority: existing.priority,
            category: existing.category,
            vendor: existing.vendor,
          },
          afterSnapshot: {
            title: dto.title?.trim() ?? existing.title,
            priority: dto.priority ?? existing.priority,
            category: dto.category ?? existing.category,
            vendor: dto.vendor !== undefined ? dto.vendor : existing.vendor,
          },
        },
        tx,
      );
    });

    return this.findOne(ownerId, id);
  }

  async transitionStatus(
    ownerId: string,
    id: string,
    dto: TransitionMaintenanceStatusDto,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance ticket not found');
    }

    const policy = evaluateMaintenanceStatusTransition({
      from: existing.status as MaintenanceStatusValue,
      to: dto.status,
    });
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const reason =
      dto.notes && dto.notes.trim().length > 0 ? dto.notes.trim() : null;

    await this.prisma.$transaction(async (tx) => {
      await tx.maintenanceRequest.update({
        where: { id: existing.id },
        data: {
          status: dto.status,
          ...(dto.status === MaintenanceStatus.CANCELED && reason
            ? { resolutionNotes: reason }
            : {}),
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'MAINTENANCE',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: { status: existing.status },
          afterSnapshot: { status: dto.status },
          reason,
        },
        tx,
      );
    });

    return this.findOne(ownerId, id);
  }

  async resolve(
    ownerId: string,
    timezone: string,
    id: string,
    dto: ResolveMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const resolvedAtIso = dto.resolvedAt ?? getTodayIsoInTimezone(timezone);
    const resolvedAt = parseIsoDateToUtcMidnight(resolvedAtIso);

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.maintenanceRequest.findFirst({
        where: { id, ownerId },
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      });
      if (!existing) {
        throw new NotFoundException('Maintenance ticket not found');
      }

      const expenseAmount = dto.createExpense?.amount ?? null;
      const deductAmount = dto.deductFromDeposit?.amount ?? null;
      const computedActual =
        dto.actualCost !== undefined && dto.actualCost !== null
          ? dto.actualCost
          : expenseAmount !== null || deductAmount !== null
            ? new Decimal(expenseAmount ?? 0)
                .plus(new Decimal(deductAmount ?? 0))
                .toNumber()
            : null;

      const policy = evaluateMaintenanceResolution({
        status: existing.status as MaintenanceStatusValue,
        costBearer: dto.costBearer,
        actualCost: computedActual,
        expenseAmount,
        deductAmount,
        hasLease: Boolean(existing.leaseId),
      });
      if (!policy.allowed) {
        throw new ConflictException(policy.message);
      }

      let expenseId: string | null = null;
      if (dto.createExpense) {
        const expCategory =
          dto.createExpense.category ??
          mapMaintenanceCategoryToExpenseCategory(
            existing.category as MaintenanceCategoryValue,
          );
        const unitLabel = existing.unit ? ` (${existing.unit.unitNumber})` : '';
        const description =
          dto.createExpense.description?.trim() ||
          `${existing.title}${unitLabel}`;

        const createdExpense = await this.expensesService.createInTransaction(
          tx,
          ownerId,
          {
            propertyId: existing.propertyId,
            unitId: existing.unitId ?? undefined,
            amount: dto.createExpense.amount,
            category: expCategory,
            description,
            expenseDate: resolvedAtIso,
            paymentMethod: dto.createExpense.paymentMethod,
            vendor:
              dto.vendor?.trim() || existing.vendor || undefined,
          },
        );
        expenseId = createdExpense.id;
      }

      let depositTransactionId: string | null = null;
      if (dto.deductFromDeposit && existing.leaseId) {
        const reason =
          dto.deductFromDeposit.reason?.trim() ||
          `صيانة: ${existing.title}`;
        const createdDeduction =
          await this.leasesService.recordDepositDeductionInTransaction(
            tx,
            ownerId,
            existing.leaseId,
            {
              amount: dto.deductFromDeposit.amount,
              transactionDate: resolvedAtIso,
              reason,
            },
          );
        depositTransactionId = createdDeduction.id;
      }

      const resolutionNotes =
        dto.resolutionNotes && dto.resolutionNotes.trim().length > 0
          ? dto.resolutionNotes.trim()
          : null;

      await tx.maintenanceRequest.update({
        where: { id: existing.id },
        data: {
          status: MaintenanceStatus.RESOLVED,
          costBearer: dto.costBearer,
          actualCost:
            computedActual !== null ? new Prisma.Decimal(computedActual) : null,
          vendor:
            dto.vendor !== undefined
              ? dto.vendor && dto.vendor.trim().length > 0
                ? dto.vendor.trim()
                : null
              : existing.vendor,
          resolvedAt,
          resolutionNotes,
          expenseId,
          depositTransactionId,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'MAINTENANCE',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: { status: existing.status },
          afterSnapshot: {
            status: MaintenanceStatus.RESOLVED,
            costBearer: dto.costBearer,
            actualCost:
              computedActual !== null ? computedActual.toFixed(2) : null,
            expenseId,
            depositTransactionId,
          },
          reason: resolutionNotes ?? 'MAINTENANCE_RESOLVED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, id);
  }

  async attachPhoto(
    ownerId: string,
    id: string,
    dto: AttachMaintenancePhotoDto,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance ticket not found');
    }

    const policy = evaluateMaintenanceMutation(
      existing.status as MaintenanceStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const attachment = await this.attachmentsService.assertOwnedAttachment(
      ownerId,
      dto.attachmentId,
    );
    if (attachment.entityType !== 'MAINTENANCE') {
      throw new BadRequestException(
        'Attachment must be uploaded with entityType MAINTENANCE',
      );
    }
    if (!attachment.mimeType.startsWith('image/')) {
      throw new BadRequestException(
        'Only image attachments (JPEG, PNG, WEBP) can be linked as maintenance photos',
      );
    }
    if (
      attachment.maintenanceRequestId &&
      attachment.maintenanceRequestId !== existing.id
    ) {
      throw new ConflictException(
        'Attachment is already linked to another maintenance ticket',
      );
    }

    await this.prisma.attachment.update({
      where: { id: attachment.id },
      data: { maintenanceRequestId: existing.id },
    });

    return this.findOne(ownerId, id);
  }

  async removePhoto(
    ownerId: string,
    id: string,
    attachmentId: string,
  ): Promise<MaintenanceRequestDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance ticket not found');
    }

    const policy = evaluateMaintenanceMutation(
      existing.status as MaintenanceStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, ownerId, maintenanceRequestId: existing.id },
    });
    if (!attachment) {
      throw new NotFoundException('Maintenance photo not found');
    }

    await this.attachmentsService.remove(ownerId, attachment.id);

    return this.findOne(ownerId, id);
  }

  async remove(
    ownerId: string,
    id: string,
  ): Promise<DeleteMaintenanceResponseDto> {
    await this.entitlementsService.assertFeature(ownerId, 'maintenance');

    const existing = await this.prisma.maintenanceRequest.findFirst({
      where: { id, ownerId },
      include: { photos: { select: { id: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Maintenance ticket not found');
    }

    const policy = evaluateMaintenanceDelete({
      status: existing.status as MaintenanceStatusValue,
      hasExpense: Boolean(existing.expenseId),
      hasDepositDeduction: Boolean(existing.depositTransactionId),
    });
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const photoIds = existing.photos.map((p) => p.id);

    await this.prisma.$transaction(async (tx) => {
      await tx.maintenanceRequest.delete({ where: { id: existing.id } });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'MAINTENANCE',
          entityId: existing.id,
          action: AuditAction.DELETE,
          beforeSnapshot: {
            title: existing.title,
            status: existing.status,
            propertyId: existing.propertyId,
          },
        },
        tx,
      );
    });

    for (const photoId of photoIds) {
      await this.attachmentsService.remove(ownerId, photoId).catch(() => {});
    }

    return { id: existing.id, deleted: true };
  }
}
