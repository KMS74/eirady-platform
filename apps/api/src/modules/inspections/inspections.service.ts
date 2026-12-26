import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  DEFAULT_INSPECTION_ITEMS,
  InspectionStatus,
  InspectionType,
  ItemCondition,
  type DeleteInspectionResponseDto,
  type InspectionComparisonResponseDto,
  type InspectionItemDto,
  type InspectionPhotoDto,
  type InspectionStatus as InspectionStatusValue,
  type InspectionType as InspectionTypeValue,
  type ItemCondition as ItemConditionValue,
  type LeaseInspectionsResponseDto,
  type LeaseStatus,
  type SupportedCurrency,
  type UnitInspectionDetailDto,
  type UnitInspectionSummaryDto,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils';
import { PrismaService } from '../../database/prisma.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { EntitlementsService } from '../billing/entitlements.service';
import { calculateDepositSummary } from '../leases/domain/deposit-calculator';
import {
  buildInspectionComparison,
  type ComparableInspectionSnapshot,
} from './domain/inspection-comparison';
import {
  evaluateInspectionCreation,
  evaluateInspectionFinalize,
  evaluateInspectionMutation,
} from './domain/inspection-mutation-policy';
import type {
  AttachInspectionPhotoDto,
  CreateInspectionDto,
  UpdateInspectionDto,
  UpsertInspectionItemsDto,
} from './dto/inspection.dto';

interface AttachmentRow {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageBucket: string;
  storageKey: string;
  inspectionItemId: string | null;
  createdAt: Date;
}

interface InspectionWithDetails {
  id: string;
  ownerId: string;
  unitId: string;
  leaseId: string;
  type: string;
  status: string;
  inspectedAt: Date;
  electricityMeter: Prisma.Decimal | null;
  waterMeter: Prisma.Decimal | null;
  gasMeter: Prisma.Decimal | null;
  keysCount: number | null;
  generalNotes: string | null;
  finalizedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lease: {
    status: string;
    propertyId: string;
    property: { name: string };
    unit: { unitNumber: string };
    tenant: { fullName: string };
  };
  items: Array<{
    id: string;
    areaKey: string;
    label: string;
    condition: string;
    notes: string | null;
    sortOrder: number;
  }>;
  photos: AttachmentRow[];
}

const INSPECTION_DETAIL_INCLUDE = {
  lease: {
    select: {
      status: true,
      propertyId: true,
      property: { select: { name: true } },
      unit: { select: { unitNumber: true } },
      tenant: { select: { fullName: true } },
    },
  },
  items: {
    orderBy: [{ sortOrder: 'asc' as const }, { areaKey: 'asc' as const }],
  },
  photos: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      storageBucket: true,
      storageKey: true,
      inspectionItemId: true,
      createdAt: true,
    },
  },
};

function decimalToStringOrNull(value: Prisma.Decimal | null): string | null {
  return value !== null ? value.toFixed(2) : null;
}

@Injectable()
export class InspectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  private toSummaryDto(
    inspection: Pick<
      InspectionWithDetails,
      | 'id'
      | 'leaseId'
      | 'unitId'
      | 'type'
      | 'status'
      | 'inspectedAt'
      | 'electricityMeter'
      | 'waterMeter'
      | 'gasMeter'
      | 'keysCount'
      | 'generalNotes'
      | 'finalizedAt'
      | 'createdAt'
      | 'updatedAt'
      | 'items'
      | 'photos'
    >,
  ): UnitInspectionSummaryDto {
    const damagedOrMissingCount = inspection.items.filter(
      (i) =>
        i.condition === ItemCondition.DAMAGED ||
        i.condition === ItemCondition.MISSING,
    ).length;

    return {
      id: inspection.id,
      leaseId: inspection.leaseId,
      unitId: inspection.unitId,
      type: inspection.type as InspectionTypeValue,
      status: inspection.status as InspectionStatusValue,
      inspectedAt: toIsoDateString(inspection.inspectedAt),
      electricityMeter: decimalToStringOrNull(inspection.electricityMeter),
      waterMeter: decimalToStringOrNull(inspection.waterMeter),
      gasMeter: decimalToStringOrNull(inspection.gasMeter),
      keysCount: inspection.keysCount,
      generalNotes: inspection.generalNotes,
      finalizedAt: inspection.finalizedAt
        ? inspection.finalizedAt.toISOString()
        : null,
      itemsCount: inspection.items.length,
      damagedOrMissingCount,
      photosCount: inspection.photos.length,
      createdAt: inspection.createdAt.toISOString(),
      updatedAt: inspection.updatedAt.toISOString(),
    };
  }

  private async hydratePhotos(
    photos: readonly AttachmentRow[],
  ): Promise<InspectionPhotoDto[]> {
    return Promise.all(
      photos.map(async (photo) => ({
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
        inspectionItemId: photo.inspectionItemId,
        createdAt: photo.createdAt.toISOString(),
      })),
    );
  }

  private async toDetailDto(
    inspection: InspectionWithDetails,
  ): Promise<UnitInspectionDetailDto> {
    const hydratedPhotos = await this.hydratePhotos(inspection.photos);
    const photosByItemId = new Map<string, InspectionPhotoDto[]>();
    const generalPhotos: InspectionPhotoDto[] = [];

    for (const photo of hydratedPhotos) {
      if (photo.inspectionItemId) {
        const list = photosByItemId.get(photo.inspectionItemId) ?? [];
        list.push(photo);
        photosByItemId.set(photo.inspectionItemId, list);
      } else {
        generalPhotos.push(photo);
      }
    }

    const items: InspectionItemDto[] = inspection.items.map((item) => ({
      id: item.id,
      areaKey: item.areaKey,
      label: item.label,
      condition: item.condition as ItemConditionValue,
      notes: item.notes,
      sortOrder: item.sortOrder,
      photos: photosByItemId.get(item.id) ?? [],
    }));

    return {
      ...this.toSummaryDto(inspection),
      propertyId: inspection.lease.propertyId,
      propertyName: inspection.lease.property.name,
      unitNumber: inspection.lease.unit.unitNumber,
      tenantName: inspection.lease.tenant.fullName,
      leaseStatus: inspection.lease.status as LeaseStatus,
      items,
      generalPhotos,
    };
  }

  async createForLease(
    ownerId: string,
    timezone: string,
    preferredLanguage: string,
    leaseId: string,
    dto: CreateInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const inspectedAtIso = dto.inspectedAt ?? getTodayIsoInTimezone(timezone);
    const inspectedAt = parseIsoDateToUtcMidnight(inspectedAtIso);

    const createdId = await this.prisma.$transaction(async (tx) => {
      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: {
          unitInspections: {
            include: {
              items: {
                orderBy: [{ sortOrder: 'asc' }, { areaKey: 'asc' }],
              },
            },
          },
        },
      });
      if (!lease) {
        throw new NotFoundException('Lease not found');
      }

      const policy = evaluateInspectionCreation({
        leaseStatus: lease.status as LeaseStatus,
        type: dto.type,
        existingTypes: lease.unitInspections.map(
          (i) => i.type as InspectionTypeValue,
        ),
      });
      if (!policy.allowed) {
        throw new ConflictException(policy.message);
      }

      const existingMoveIn = lease.unitInspections.find(
        (i) => i.type === InspectionType.MOVE_IN,
      );

      // Clone MOVE_IN checklist items (including custom items) when creating MOVE_OUT
      // Note: Prisma automatically populates both `inspectionId` and `ownerId` on nested create
      // via the composite relation `(inspectionId, ownerId) -> UnitInspection(id, ownerId)`.
      const seededItems =
        dto.type === InspectionType.MOVE_OUT &&
        existingMoveIn &&
        existingMoveIn.items.length > 0
          ? existingMoveIn.items.map((item, idx) => ({
              areaKey: item.areaKey,
              label: item.label,
              condition: ItemCondition.GOOD,
              notes: null,
              sortOrder: item.sortOrder ?? idx,
            }))
          : DEFAULT_INSPECTION_ITEMS.map((item) => ({
              areaKey: item.areaKey,
              label: preferredLanguage === 'en' ? item.labelEn : item.labelAr,
              condition: ItemCondition.GOOD,
              notes: null,
              sortOrder: item.sortOrder,
            }));

      const inspection = await tx.unitInspection.create({
        data: {
          ownerId,
          unitId: lease.unitId,
          leaseId: lease.id,
          type: dto.type,
          status: InspectionStatus.DRAFT,
          inspectedAt,
          electricityMeter:
            dto.electricityMeter !== undefined && dto.electricityMeter !== null
              ? new Prisma.Decimal(dto.electricityMeter)
              : null,
          waterMeter:
            dto.waterMeter !== undefined && dto.waterMeter !== null
              ? new Prisma.Decimal(dto.waterMeter)
              : null,
          gasMeter:
            dto.gasMeter !== undefined && dto.gasMeter !== null
              ? new Prisma.Decimal(dto.gasMeter)
              : null,
          keysCount: dto.keysCount ?? null,
          generalNotes:
            dto.generalNotes && dto.generalNotes.trim().length > 0
              ? dto.generalNotes.trim()
              : null,
          items: {
            create: seededItems,
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: inspection.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            leaseId: lease.id,
            unitId: lease.unitId,
            type: inspection.type,
            inspectedAt: inspectedAtIso,
            seededItemsCount: seededItems.length,
          },
        },
        tx,
      );

      return inspection.id;
    });

    return this.findOne(ownerId, createdId);
  }

  async listForLease(
    ownerId: string,
    leaseId: string,
  ): Promise<LeaseInspectionsResponseDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      select: { id: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const inspections = await this.prisma.unitInspection.findMany({
      where: { ownerId, leaseId },
      include: INSPECTION_DETAIL_INCLUDE,
    });

    const moveInRow =
      inspections.find((i) => i.type === InspectionType.MOVE_IN) ?? null;
    const moveOutRow =
      inspections.find((i) => i.type === InspectionType.MOVE_OUT) ?? null;

    const comparison =
      moveInRow && moveOutRow
        ? buildInspectionComparison(
            this.toComparableWithoutPhotos(moveInRow),
            this.toComparableWithoutPhotos(moveOutRow),
          )
        : null;

    return {
      leaseId,
      moveIn: moveInRow ? this.toSummaryDto(moveInRow) : null,
      moveOut: moveOutRow ? this.toSummaryDto(moveOutRow) : null,
      canCompare: Boolean(moveInRow && moveOutRow),
      worsenedCount: comparison?.worsenedCount ?? 0,
    };
  }

  private toComparableWithoutPhotos(
    inspection: InspectionWithDetails,
  ): ComparableInspectionSnapshot {
    return {
      electricityMeter: decimalToStringOrNull(inspection.electricityMeter),
      waterMeter: decimalToStringOrNull(inspection.waterMeter),
      gasMeter: decimalToStringOrNull(inspection.gasMeter),
      keysCount: inspection.keysCount,
      items: inspection.items.map((item) => ({
        areaKey: item.areaKey,
        label: item.label,
        condition: item.condition as ItemConditionValue,
        notes: item.notes,
        sortOrder: item.sortOrder,
        photos: [],
      })),
    };
  }

  async findOne(
    ownerId: string,
    inspectionId: string,
  ): Promise<UnitInspectionDetailDto> {
    const inspection = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
      include: INSPECTION_DETAIL_INCLUDE,
    });
    if (!inspection) {
      throw new NotFoundException('Inspection not found');
    }
    return this.toDetailDto(inspection);
  }

  async update(
    ownerId: string,
    inspectionId: string,
    dto: UpdateInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionMutation(
      existing.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const updateData: Prisma.UnitInspectionUpdateInput = {};
    if (dto.inspectedAt !== undefined) {
      updateData.inspectedAt = parseIsoDateToUtcMidnight(dto.inspectedAt);
    }
    if (dto.electricityMeter !== undefined) {
      updateData.electricityMeter =
        dto.electricityMeter === null
          ? null
          : new Prisma.Decimal(dto.electricityMeter);
    }
    if (dto.waterMeter !== undefined) {
      updateData.waterMeter =
        dto.waterMeter === null ? null : new Prisma.Decimal(dto.waterMeter);
    }
    if (dto.gasMeter !== undefined) {
      updateData.gasMeter =
        dto.gasMeter === null ? null : new Prisma.Decimal(dto.gasMeter);
    }
    if (dto.keysCount !== undefined) {
      updateData.keysCount = dto.keysCount;
    }
    if (dto.generalNotes !== undefined) {
      updateData.generalNotes =
        dto.generalNotes && dto.generalNotes.trim().length > 0
          ? dto.generalNotes.trim()
          : null;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.update({
        where: { id: existing.id },
        data: updateData,
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          afterSnapshot: {
            inspectedAt: dto.inspectedAt ?? toIsoDateString(existing.inspectedAt),
            keysCount:
              dto.keysCount !== undefined ? dto.keysCount : existing.keysCount,
          },
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async upsertItems(
    ownerId: string,
    inspectionId: string,
    dto: UpsertInspectionItemsDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const normalizedItems = dto.items.map((item, idx) => ({
      areaKey: item.areaKey.trim(),
      label: item.label.trim(),
      condition: item.condition,
      notes:
        item.notes && item.notes.trim().length > 0 ? item.notes.trim() : null,
      sortOrder: item.sortOrder ?? idx,
    }));

    const seenKeys = new Set<string>();
    for (const item of normalizedItems) {
      if (!item.areaKey || !item.label) {
        throw new BadRequestException(
          'Each checklist item must have a non-empty areaKey and label',
        );
      }
      if (seenKeys.has(item.areaKey)) {
        throw new BadRequestException(
          `Duplicate checklist areaKey in request: ${item.areaKey}`,
        );
      }
      seenKeys.add(item.areaKey);
    }

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.unitInspection.findFirst({
        where: { id: inspectionId, ownerId },
        include: { items: true },
      });
      if (!existing) {
        throw new NotFoundException('Inspection not found');
      }

      const policy = evaluateInspectionMutation(
        existing.status as InspectionStatusValue,
      );
      if (!policy.allowed) {
        throw new ConflictException(policy.message);
      }

      const existingByKey = new Map(
        existing.items.map((item) => [item.areaKey, item]),
      );

      // Delete removed items (photos stay attached to inspection with inspectionItemId=null via ON DELETE SET NULL)
      const removedIds = existing.items
        .filter((item) => !seenKeys.has(item.areaKey))
        .map((item) => item.id);
      if (removedIds.length > 0) {
        await tx.inspectionItem.deleteMany({
          where: { id: { in: removedIds }, ownerId },
        });
      }

      // Upsert items in place to preserve existing item IDs and their photo links
      for (const item of normalizedItems) {
        const match = existingByKey.get(item.areaKey);
        if (match) {
          await tx.inspectionItem.update({
            where: { id: match.id },
            data: {
              label: item.label,
              condition: item.condition,
              notes: item.notes,
              sortOrder: item.sortOrder,
            },
          });
        } else {
          await tx.inspectionItem.create({
            data: {
              ownerId,
              inspectionId: existing.id,
              areaKey: item.areaKey,
              label: item.label,
              condition: item.condition,
              notes: item.notes,
              sortOrder: item.sortOrder,
            },
          });
        }
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          afterSnapshot: {
            itemsCount: normalizedItems.length,
          },
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async attachPhoto(
    ownerId: string,
    inspectionId: string,
    dto: AttachInspectionPhotoDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const inspection = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
      include: { items: { select: { id: true } } },
    });
    if (!inspection) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionMutation(
      inspection.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const attachment = await this.attachmentsService.assertOwnedAttachment(
      ownerId,
      dto.attachmentId,
    );

    if (attachment.entityType !== 'INSPECTION') {
      throw new BadRequestException(
        'Attachment must be uploaded with entityType INSPECTION',
      );
    }
    if (!attachment.mimeType.startsWith('image/')) {
      throw new BadRequestException(
        'Only image attachments (JPEG, PNG, WEBP) can be linked as inspection photos',
      );
    }
    if (
      attachment.inspectionId &&
      attachment.inspectionId !== inspection.id
    ) {
      throw new ConflictException(
        'Attachment is already linked to a different inspection',
      );
    }

    if (dto.inspectionItemId) {
      const itemBelongs = inspection.items.some(
        (i) => i.id === dto.inspectionItemId,
      );
      if (!itemBelongs) {
        throw new NotFoundException(
          'Checklist item not found in this inspection',
        );
      }
    }

    await this.prisma.attachment.update({
      where: { id: attachment.id },
      data: {
        inspectionId: inspection.id,
        inspectionItemId: dto.inspectionItemId ?? null,
      },
    });

    return this.findOne(ownerId, inspectionId);
  }

  async removePhoto(
    ownerId: string,
    inspectionId: string,
    attachmentId: string,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const inspection = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
    });
    if (!inspection) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionMutation(
      inspection.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, ownerId, inspectionId: inspection.id },
    });
    if (!attachment) {
      throw new NotFoundException('Inspection photo not found');
    }

    await this.attachmentsService.remove(ownerId, attachment.id);

    return this.findOne(ownerId, inspectionId);
  }

  async finalize(
    ownerId: string,
    inspectionId: string,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
      include: {
        _count: { select: { items: true, photos: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionFinalize({
      status: existing.status as InspectionStatusValue,
      itemsCount: existing._count.items,
    });
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const finalizedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.update({
        where: { id: existing.id },
        data: {
          status: InspectionStatus.FINALIZED,
          finalizedAt,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.ACTIVATE,
          beforeSnapshot: { status: existing.status },
          afterSnapshot: {
            status: InspectionStatus.FINALIZED,
            finalizedAt: finalizedAt.toISOString(),
            itemsCount: existing._count.items,
            photosCount: existing._count.photos,
          },
          reason: 'INSPECTION_FINALIZED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async remove(
    ownerId: string,
    inspectionId: string,
  ): Promise<DeleteInspectionResponseDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
      include: { photos: { select: { id: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionMutation(
      existing.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const photoIds = existing.photos.map((p) => p.id);

    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.delete({
        where: { id: existing.id },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.DELETE,
          beforeSnapshot: {
            leaseId: existing.leaseId,
            type: existing.type,
            status: existing.status,
          },
        },
        tx,
      );
    });

    // Clean up now-unlinked draft photo objects & reclaim storage quota
    for (const photoId of photoIds) {
      await this.attachmentsService.remove(ownerId, photoId).catch(() => {});
    }

    return { id: existing.id, deleted: true };
  }

  async getComparison(
    ownerId: string,
    leaseId: string,
  ): Promise<InspectionComparisonResponseDto> {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: {
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
        tenant: { select: { fullName: true } },
        depositTransactions: {
          select: { type: true, amount: true, status: true },
        },
        unitInspections: {
          include: INSPECTION_DETAIL_INCLUDE,
        },
      },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const moveInRow =
      lease.unitInspections.find((i) => i.type === InspectionType.MOVE_IN) ??
      null;
    const moveOutRow =
      lease.unitInspections.find((i) => i.type === InspectionType.MOVE_OUT) ??
      null;

    const [moveInDetail, moveOutDetail] = await Promise.all([
      moveInRow ? this.toDetailDto(moveInRow) : Promise.resolve(null),
      moveOutRow ? this.toDetailDto(moveOutRow) : Promise.resolve(null),
    ]);

    const comparison = buildInspectionComparison(moveInDetail, moveOutDetail);

    const depositSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
      (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
    );

    return {
      leaseId: lease.id,
      propertyName: lease.property.name,
      unitNumber: lease.unit.unitNumber,
      tenantName: lease.tenant.fullName,
      heldDepositBalance: depositSummary.heldBalance,
      currency: (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      moveIn: moveInRow ? this.toSummaryDto(moveInRow) : null,
      moveOut: moveOutRow ? this.toSummaryDto(moveOutRow) : null,
      ...comparison,
    };
  }
}
