import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AttachmentEntityType,
  DEFAULT_CURRENCY,
  DEFAULT_INSPECTION_ITEMS,
  InspectionStatus,
  InspectionType,
  ItemCondition,
  NotificationType,
  type DeleteInspectionResponseDto,
  type InspectionAddendumDto,
  type InspectionComparisonResponseDto,
  type InspectionItemDto,
  type InspectionPhotoDto,
  type InspectionStatus as InspectionStatusValue,
  type InspectionType as InspectionTypeValue,
  type ItemCondition as ItemConditionValue,
  type LeaseInspectionsResponseDto,
  type LeaseStatus,
  type PreviousUnitTemplateSummaryDto,
  type PublicInspectionViewDto,
  type SupportedCurrency,
  type UnitInspectionDetailDto,
  type UnitInspectionSummaryDto,
} from '@eirady/shared';
import { AuditAction, Prisma, TransactionStatus } from '@prisma/client';
import { randomBytes } from 'crypto';
import { Decimal } from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '@/common/utils/date.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AttachmentsService } from '@/modules/attachments/attachments.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import { calculateDepositSummary } from '@/modules/leases/domain/deposit-calculator.js';
import {
  buildInspectionComparison,
  type ComparableInspectionSnapshot,
} from './domain/inspection-comparison.js';
import {
  evaluateInspectionAddendum,
  evaluateInspectionCreation,
  evaluateInspectionDelete,
  evaluateInspectionFinalize,
  evaluateInspectionMutation,
  evaluateInspectionReopen,
  evaluateInspectionShare,
  parseSignaturePngDataUrl,
} from './domain/inspection-mutation-policy.js';
import type {
  AcknowledgeInspectionDto,
  AttachInspectionPhotoDto,
  CreateInspectionAddendumDto,
  CreateInspectionDto,
  CreateShareLinkDto,
  ReopenInspectionDto,
  UpdateInspectionDto,
  UpsertInspectionItemsDto,
} from './dto/inspection.dto.js';

interface AttachmentRow {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageBucket: string;
  storageKey: string;
  inspectionItemId: string | null;
  inspectionAddendumId: string | null;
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
  electricityCardBalance: Prisma.Decimal | null;
  waterCardBalance: Prisma.Decimal | null;
  gasCardBalance: Prisma.Decimal | null;
  electricityCardHandedOver: boolean | null;
  waterCardHandedOver: boolean | null;
  gasCardHandedOver: boolean | null;
  keysCount: number | null;
  generalNotes: string | null;
  finalizedAt: Date | null;
  revisionNumber: number;
  originalFinalizedAt: Date | null;
  lastReopenedAt: Date | null;
  lastReopenReason: string | null;
  shareToken: string | null;
  shareTokenExpiresAt: Date | null;
  tenantSignedAt: Date | null;
  tenantSignerName: string | null;
  tenantSignoffComment: string | null;
  createdAt: Date;
  updatedAt: Date;
  owner: {
    fullName: string;
    businessName: string | null;
  };
  lease: {
    status: string;
    propertyId: string;
    property: { name: string };
    unit: { unitNumber: string };
    tenant: { fullName: string; phone: string | null };
  };
  tenantSignatureAttachment: {
    id: string;
    originalName: string;
    mimeType: string;
    storageBucket: string;
    storageKey: string;
  } | null;
  items: Array<{
    id: string;
    areaKey: string;
    label: string;
    condition: string;
    notes: string | null;
    quantity: number | null;
    room: string | null;
    estimatedRepairCost: Prisma.Decimal | null;
    sortOrder: number;
  }>;
  addendums: Array<{
    id: string;
    note: string;
    createdAt: Date;
  }>;
  deductions: Array<{
    id: string;
  }>;
  photos: AttachmentRow[];
}

const INSPECTION_DETAIL_INCLUDE = {
  owner: {
    select: {
      fullName: true,
      businessName: true,
    },
  },
  lease: {
    select: {
      status: true,
      propertyId: true,
      property: { select: { name: true } },
      unit: { select: { unitNumber: true } },
      tenant: { select: { fullName: true, phone: true } },
    },
  },
  tenantSignatureAttachment: {
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      storageBucket: true,
      storageKey: true,
    },
  },
  items: {
    orderBy: [{ sortOrder: 'asc' as const }, { areaKey: 'asc' as const }],
  },
  addendums: {
    orderBy: { createdAt: 'asc' as const },
    select: {
      id: true,
      note: true,
      createdAt: true,
    },
  },
  deductions: {
    where: { status: TransactionStatus.POSTED },
    select: { id: true },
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
      inspectionAddendumId: true,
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
      | 'electricityCardBalance'
      | 'waterCardBalance'
      | 'gasCardBalance'
      | 'electricityCardHandedOver'
      | 'waterCardHandedOver'
      | 'gasCardHandedOver'
      | 'keysCount'
      | 'generalNotes'
      | 'finalizedAt'
      | 'revisionNumber'
      | 'originalFinalizedAt'
      | 'lastReopenedAt'
      | 'lastReopenReason'
      | 'shareToken'
      | 'shareTokenExpiresAt'
      | 'tenantSignedAt'
      | 'tenantSignerName'
      | 'tenantSignoffComment'
      | 'createdAt'
      | 'updatedAt'
      | 'items'
      | 'addendums'
      | 'deductions'
      | 'photos'
    >,
  ): UnitInspectionSummaryDto {
    const damagedOrMissingCount = inspection.items.filter(
      (i) =>
        i.condition === ItemCondition.DAMAGED ||
        i.condition === ItemCondition.MISSING,
    ).length;

    let totalRepair = new Decimal(0);
    for (const item of inspection.items) {
      if (item.estimatedRepairCost !== null) {
        const val = new Decimal(item.estimatedRepairCost.toString());
        if (val.gt(0)) {
          totalRepair = totalRepair.plus(val);
        }
      }
    }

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
      electricityCardBalance: decimalToStringOrNull(
        inspection.electricityCardBalance,
      ),
      waterCardBalance: decimalToStringOrNull(inspection.waterCardBalance),
      gasCardBalance: decimalToStringOrNull(inspection.gasCardBalance),
      electricityCardHandedOver: inspection.electricityCardHandedOver,
      waterCardHandedOver: inspection.waterCardHandedOver,
      gasCardHandedOver: inspection.gasCardHandedOver,
      keysCount: inspection.keysCount,
      generalNotes: inspection.generalNotes,
      finalizedAt: inspection.finalizedAt
        ? inspection.finalizedAt.toISOString()
        : null,
      revisionNumber: inspection.revisionNumber,
      originalFinalizedAt: inspection.originalFinalizedAt
        ? inspection.originalFinalizedAt.toISOString()
        : null,
      lastReopenedAt: inspection.lastReopenedAt
        ? inspection.lastReopenedAt.toISOString()
        : null,
      lastReopenReason: inspection.lastReopenReason,
      shareToken: inspection.shareToken,
      shareTokenExpiresAt: inspection.shareTokenExpiresAt
        ? inspection.shareTokenExpiresAt.toISOString()
        : null,
      tenantSignedAt: inspection.tenantSignedAt
        ? inspection.tenantSignedAt.toISOString()
        : null,
      tenantSignerName: inspection.tenantSignerName,
      tenantSignoffComment: inspection.tenantSignoffComment,
      itemsCount: inspection.items.length,
      damagedOrMissingCount,
      photosCount: inspection.photos.length,
      addendumsCount: inspection.addendums.length,
      totalEstimatedRepairCost: totalRepair.toFixed(2),
      postedDeductionsCount: inspection.deductions.length,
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
        inspectionAddendumId: photo.inspectionAddendumId,
        createdAt: photo.createdAt.toISOString(),
      })),
    );
  }

  private async toDetailDto(
    inspection: InspectionWithDetails,
  ): Promise<UnitInspectionDetailDto> {
    const hydratedPhotos = await this.hydratePhotos(inspection.photos);
    const photosByItemId = new Map<string, InspectionPhotoDto[]>();
    const photosByAddendumId = new Map<string, InspectionPhotoDto[]>();
    const generalPhotos: InspectionPhotoDto[] = [];

    for (const photo of hydratedPhotos) {
      if (photo.inspectionAddendumId) {
        const list = photosByAddendumId.get(photo.inspectionAddendumId) ?? [];
        list.push(photo);
        photosByAddendumId.set(photo.inspectionAddendumId, list);
      } else if (photo.inspectionItemId) {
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
      quantity: item.quantity,
      room: item.room,
      estimatedRepairCost: decimalToStringOrNull(item.estimatedRepairCost),
      sortOrder: item.sortOrder,
      photos: photosByItemId.get(item.id) ?? [],
    }));

    const addendums: InspectionAddendumDto[] = inspection.addendums.map(
      (add) => ({
        id: add.id,
        note: add.note,
        photos: photosByAddendumId.get(add.id) ?? [],
        createdAt: add.createdAt.toISOString(),
      }),
    );

    const reopenPolicy = evaluateInspectionReopen({
      status: inspection.status as InspectionStatusValue,
      postedDeductionsCount: inspection.deductions.length,
      tenantSignedAt: inspection.tenantSignedAt,
    });

    const tenantSignatureUrl = inspection.tenantSignatureAttachment
      ? await this.attachmentsService.getPresignedUrlForKey(
          inspection.tenantSignatureAttachment.storageKey,
          inspection.tenantSignatureAttachment.originalName,
          inspection.tenantSignatureAttachment.mimeType,
          900,
          inspection.tenantSignatureAttachment.storageBucket,
        )
      : null;

    return {
      ...this.toSummaryDto(inspection),
      propertyId: inspection.lease.propertyId,
      propertyName: inspection.lease.property.name,
      unitNumber: inspection.lease.unit.unitNumber,
      tenantName: inspection.lease.tenant.fullName,
      tenantPhone: inspection.lease.tenant.phone,
      leaseStatus: inspection.lease.status as LeaseStatus,
      canReopen: reopenPolicy.allowed,
      tenantSignatureUrl,
      items,
      generalPhotos,
      addendums,
    };
  }

  private async toPublicViewDto(
    inspection: InspectionWithDetails,
  ): Promise<PublicInspectionViewDto> {
    const detail = await this.toDetailDto(inspection);
    return {
      id: detail.id,
      type: detail.type,
      inspectedAt: detail.inspectedAt,
      finalizedAt: detail.finalizedAt,
      revisionNumber: detail.revisionNumber,
      originalFinalizedAt: detail.originalFinalizedAt,
      lastReopenReason: detail.lastReopenReason,
      propertyName: detail.propertyName,
      unitNumber: detail.unitNumber,
      tenantName: detail.tenantName,
      landlordName:
        inspection.owner.businessName?.trim() || inspection.owner.fullName,
      electricityMeter: detail.electricityMeter,
      waterMeter: detail.waterMeter,
      gasMeter: detail.gasMeter,
      electricityCardBalance: detail.electricityCardBalance,
      waterCardBalance: detail.waterCardBalance,
      gasCardBalance: detail.gasCardBalance,
      electricityCardHandedOver: detail.electricityCardHandedOver,
      waterCardHandedOver: detail.waterCardHandedOver,
      gasCardHandedOver: detail.gasCardHandedOver,
      keysCount: detail.keysCount,
      generalNotes: detail.generalNotes,
      items: detail.items,
      generalPhotos: detail.generalPhotos,
      addendums: detail.addendums,
      tenantSignedAt: detail.tenantSignedAt,
      tenantSignerName: detail.tenantSignerName,
      tenantSignoffComment: detail.tenantSignoffComment,
      tenantSignatureUrl: detail.tenantSignatureUrl,
      shareTokenExpiresAt: detail.shareTokenExpiresAt,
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

      // Optional reusable unit checklist memory for MOVE_IN (clones items/quantities/rooms only; resets condition/notes/photos)
      let previousUnitItems:
        | Array<{
            areaKey: string;
            label: string;
            quantity: number | null;
            room: string | null;
            sortOrder: number;
          }>
        | null = null;

      if (
        dto.type === InspectionType.MOVE_IN &&
        dto.cloneFromPreviousUnitInspection
      ) {
        const previousUnitInspection = await tx.unitInspection.findFirst({
          where: {
            ownerId,
            unitId: lease.unitId,
            leaseId: { not: lease.id },
            items: { some: {} },
          },
          orderBy: [{ inspectedAt: 'desc' }, { createdAt: 'desc' }],
          include: {
            items: {
              orderBy: [{ sortOrder: 'asc' }, { areaKey: 'asc' }],
              select: {
                areaKey: true,
                label: true,
                quantity: true,
                room: true,
                sortOrder: true,
              },
            },
          },
        });
        if (previousUnitInspection && previousUnitInspection.items.length > 0) {
          previousUnitItems = previousUnitInspection.items;
        }
      }

      // Clone MOVE_IN checklist items (including custom items, quantities & rooms) when creating MOVE_OUT
      // Note: Prisma automatically populates both `inspectionId` and `ownerId` on nested create
      // via the composite relation `(inspectionId, ownerId) -> UnitInspection(id, ownerId)`.
      const seededItems =
        (dto.type === InspectionType.MOVE_OUT ||
          dto.type === InspectionType.PERIODIC) &&
        existingMoveIn &&
        existingMoveIn.items.length > 0
          ? existingMoveIn.items.map((item, idx) => ({
              areaKey: item.areaKey,
              label: item.label,
              condition: ItemCondition.GOOD,
              notes: null,
              quantity: item.quantity,
              room: item.room,
              estimatedRepairCost: null,
              sortOrder: item.sortOrder ?? idx,
            }))
          : previousUnitItems
            ? previousUnitItems.map((item, idx) => ({
                areaKey: item.areaKey,
                label: item.label,
                condition: ItemCondition.GOOD,
                notes: null,
                quantity: item.quantity,
                room: item.room,
                estimatedRepairCost: null,
                sortOrder: item.sortOrder ?? idx,
              }))
            : DEFAULT_INSPECTION_ITEMS.map((item) => ({
                areaKey: item.areaKey,
                label: preferredLanguage === 'en' ? item.labelEn : item.labelAr,
                condition: ItemCondition.GOOD,
                notes: null,
                quantity: null,
                room: null,
                estimatedRepairCost: null,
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
          electricityCardBalance:
            dto.electricityCardBalance !== undefined &&
            dto.electricityCardBalance !== null
              ? new Prisma.Decimal(dto.electricityCardBalance)
              : null,
          waterCardBalance:
            dto.waterCardBalance !== undefined && dto.waterCardBalance !== null
              ? new Prisma.Decimal(dto.waterCardBalance)
              : null,
          gasCardBalance:
            dto.gasCardBalance !== undefined && dto.gasCardBalance !== null
              ? new Prisma.Decimal(dto.gasCardBalance)
              : null,
          electricityCardHandedOver: dto.electricityCardHandedOver ?? null,
          waterCardHandedOver: dto.waterCardHandedOver ?? null,
          gasCardHandedOver: dto.gasCardHandedOver ?? null,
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
      select: { id: true, unitId: true },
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
    const periodicRows = inspections
      .filter((i) => i.type === InspectionType.PERIODIC)
      .sort(
        (a, b) =>
          b.inspectedAt.getTime() - a.inspectedAt.getTime() ||
          b.createdAt.getTime() - a.createdAt.getTime(),
      );

    let previousUnitTemplate: PreviousUnitTemplateSummaryDto | null = null;
    if (!moveInRow) {
      const prior = await this.prisma.unitInspection.findFirst({
        where: {
          ownerId,
          unitId: lease.unitId,
          leaseId: { not: leaseId },
          items: { some: {} },
        },
        orderBy: [{ inspectedAt: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          inspectedAt: true,
          _count: { select: { items: true } },
        },
      });
      if (prior && prior._count.items > 0) {
        previousUnitTemplate = {
          sourceInspectionId: prior.id,
          sourceInspectedAt: toIsoDateString(prior.inspectedAt),
          itemsCount: prior._count.items,
        };
      }
    }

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
      periodic: periodicRows.map((row) => this.toSummaryDto(row)),
      canCompare: Boolean(moveInRow && moveOutRow),
      worsenedCount: comparison?.worsenedCount ?? 0,
      previousUnitTemplate,
    };
  }

  private toComparableWithoutPhotos(
    inspection: InspectionWithDetails,
  ): ComparableInspectionSnapshot {
    return {
      electricityMeter: decimalToStringOrNull(inspection.electricityMeter),
      waterMeter: decimalToStringOrNull(inspection.waterMeter),
      gasMeter: decimalToStringOrNull(inspection.gasMeter),
      electricityCardBalance: decimalToStringOrNull(
        inspection.electricityCardBalance,
      ),
      waterCardBalance: decimalToStringOrNull(inspection.waterCardBalance),
      gasCardBalance: decimalToStringOrNull(inspection.gasCardBalance),
      electricityCardHandedOver: inspection.electricityCardHandedOver,
      waterCardHandedOver: inspection.waterCardHandedOver,
      gasCardHandedOver: inspection.gasCardHandedOver,
      keysCount: inspection.keysCount,
      items: inspection.items.map((item) => ({
        areaKey: item.areaKey,
        label: item.label,
        condition: item.condition as ItemConditionValue,
        notes: item.notes,
        quantity: item.quantity,
        room: item.room,
        estimatedRepairCost: decimalToStringOrNull(item.estimatedRepairCost),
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
    if (dto.electricityCardBalance !== undefined) {
      updateData.electricityCardBalance =
        dto.electricityCardBalance === null
          ? null
          : new Prisma.Decimal(dto.electricityCardBalance);
    }
    if (dto.waterCardBalance !== undefined) {
      updateData.waterCardBalance =
        dto.waterCardBalance === null
          ? null
          : new Prisma.Decimal(dto.waterCardBalance);
    }
    if (dto.gasCardBalance !== undefined) {
      updateData.gasCardBalance =
        dto.gasCardBalance === null
          ? null
          : new Prisma.Decimal(dto.gasCardBalance);
    }
    if (dto.electricityCardHandedOver !== undefined) {
      updateData.electricityCardHandedOver = dto.electricityCardHandedOver;
    }
    if (dto.waterCardHandedOver !== undefined) {
      updateData.waterCardHandedOver = dto.waterCardHandedOver;
    }
    if (dto.gasCardHandedOver !== undefined) {
      updateData.gasCardHandedOver = dto.gasCardHandedOver;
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
      quantity: item.quantity ?? null,
      room: item.room && item.room.trim().length > 0 ? item.room.trim() : null,
      estimatedRepairCost:
        item.estimatedRepairCost !== undefined &&
        item.estimatedRepairCost !== null
          ? new Prisma.Decimal(item.estimatedRepairCost)
          : null,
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

      // Batch new checklist items via createMany and update existing items in bounded chunks (H4)
      const itemsToCreate: Prisma.InspectionItemCreateManyInput[] = [];
      const itemsToUpdate: Array<{
        id: string;
        data: Prisma.InspectionItemUpdateInput;
      }> = [];

      for (const item of normalizedItems) {
        const match = existingByKey.get(item.areaKey);
        if (match) {
          itemsToUpdate.push({
            id: match.id,
            data: {
              label: item.label,
              condition: item.condition,
              notes: item.notes,
              quantity: item.quantity,
              room: item.room,
              estimatedRepairCost: item.estimatedRepairCost,
              sortOrder: item.sortOrder,
            },
          });
        } else {
          itemsToCreate.push({
            ownerId,
            inspectionId: existing.id,
            areaKey: item.areaKey,
            label: item.label,
            condition: item.condition,
            notes: item.notes,
            quantity: item.quantity,
            room: item.room,
            estimatedRepairCost: item.estimatedRepairCost,
            sortOrder: item.sortOrder,
          });
        }
      }

      if (itemsToCreate.length > 0) {
        await tx.inspectionItem.createMany({ data: itemsToCreate });
      }

      const UPDATE_CHUNK_SIZE = 10;
      for (let i = 0; i < itemsToUpdate.length; i += UPDATE_CHUNK_SIZE) {
        const chunk = itemsToUpdate.slice(i, i + UPDATE_CHUNK_SIZE);
        await Promise.all(
          chunk.map((entry) =>
            tx.inspectionItem.update({
              where: { id: entry.id },
              data: entry.data,
            }),
          ),
        );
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
          originalFinalizedAt: existing.originalFinalizedAt ?? finalizedAt,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.ACTIVATE,
          beforeSnapshot: {
            status: existing.status,
            revisionNumber: existing.revisionNumber,
          },
          afterSnapshot: {
            status: InspectionStatus.FINALIZED,
            finalizedAt: finalizedAt.toISOString(),
            revisionNumber: existing.revisionNumber,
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

  async reopen(
    ownerId: string,
    inspectionId: string,
    dto: ReopenInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const reason = dto.reason.trim();
    if (reason.length < 5) {
      throw new BadRequestException(
        'A correction reason of at least 5 characters is required',
      );
    }

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
      include: {
        items: {
          orderBy: [{ sortOrder: 'asc' }, { areaKey: 'asc' }],
        },
        deductions: {
          where: { status: TransactionStatus.POSTED },
          select: { id: true },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionReopen({
      status: existing.status as InspectionStatusValue,
      postedDeductionsCount: existing.deductions.length,
      tenantSignedAt: existing.tenantSignedAt,
    });
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const reopenedAt = new Date();
    const nextRevision = existing.revisionNumber + 1;

    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.update({
        where: { id: existing.id },
        data: {
          status: InspectionStatus.DRAFT,
          revisionNumber: nextRevision,
          originalFinalizedAt:
            existing.originalFinalizedAt ?? existing.finalizedAt,
          lastReopenedAt: reopenedAt,
          lastReopenReason: reason,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            status: existing.status,
            revisionNumber: existing.revisionNumber,
            finalizedAt: existing.finalizedAt?.toISOString() ?? null,
            electricityMeter: decimalToStringOrNull(existing.electricityMeter),
            waterMeter: decimalToStringOrNull(existing.waterMeter),
            gasMeter: decimalToStringOrNull(existing.gasMeter),
            keysCount: existing.keysCount,
            items: existing.items.map((item) => ({
              areaKey: item.areaKey,
              label: item.label,
              condition: item.condition,
              quantity: item.quantity,
              room: item.room,
              estimatedRepairCost: decimalToStringOrNull(
                item.estimatedRepairCost,
              ),
              notes: item.notes,
            })),
          },
          afterSnapshot: {
            status: InspectionStatus.DRAFT,
            revisionNumber: nextRevision,
            lastReopenedAt: reopenedAt.toISOString(),
          },
          reason,
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async createAddendum(
    ownerId: string,
    inspectionId: string,
    dto: CreateInspectionAddendumDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const note = dto.note.trim();
    if (note.length < 2) {
      throw new BadRequestException('Addendum note cannot be empty');
    }

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionAddendum(
      existing.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const uniqueAttachmentIds = Array.from(new Set(dto.attachmentIds ?? []));
    for (const attachmentId of uniqueAttachmentIds) {
      const attachment = await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        attachmentId,
      );
      if (attachment.entityType !== 'INSPECTION') {
        throw new BadRequestException(
          'Attachment must be uploaded with entityType INSPECTION',
        );
      }
      if (!attachment.mimeType.startsWith('image/')) {
        throw new BadRequestException(
          'Only image attachments (JPEG, PNG, WEBP) can be linked to an addendum',
        );
      }
      if (
        attachment.inspectionId &&
        attachment.inspectionId !== existing.id
      ) {
        throw new ConflictException(
          'Attachment is already linked to a different inspection',
        );
      }
      if (attachment.inspectionAddendumId) {
        throw new ConflictException(
          'Attachment is already linked to an addendum',
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      const addendum = await tx.inspectionAddendum.create({
        data: {
          ownerId,
          inspectionId: existing.id,
          note,
        },
      });

      if (uniqueAttachmentIds.length > 0) {
        await tx.attachment.updateMany({
          where: { id: { in: uniqueAttachmentIds }, ownerId },
          data: {
            inspectionId: existing.id,
            inspectionItemId: null,
            inspectionAddendumId: addendum.id,
          },
        });
      }

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          afterSnapshot: {
            addendumId: addendum.id,
            note,
            photosCount: uniqueAttachmentIds.length,
          },
          reason: 'INSPECTION_ADDENDUM_ADDED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async createShareLink(
    ownerId: string,
    inspectionId: string,
    dto: CreateShareLinkDto,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    const policy = evaluateInspectionShare(
      existing.status as InspectionStatusValue,
    );
    if (!policy.allowed) {
      throw new ConflictException(policy.message);
    }

    const expiresInDays = dto.expiresInDays ?? 14;
    const shareToken = randomBytes(32).toString('base64url');
    const shareTokenExpiresAt = new Date(
      Date.now() + expiresInDays * 24 * 60 * 60 * 1000,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.update({
        where: { id: existing.id },
        data: {
          shareToken,
          shareTokenExpiresAt,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          afterSnapshot: {
            shareTokenExpiresAt: shareTokenExpiresAt.toISOString(),
          },
          reason: 'INSPECTION_SHARE_LINK_GENERATED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async revokeShareLink(
    ownerId: string,
    inspectionId: string,
  ): Promise<UnitInspectionDetailDto> {
    await this.entitlementsService.assertFeature(ownerId, 'unitInspections');

    const existing = await this.prisma.unitInspection.findFirst({
      where: { id: inspectionId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Inspection not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.unitInspection.update({
        where: { id: existing.id },
        data: {
          shareToken: null,
          shareTokenExpiresAt: null,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'INSPECTION',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          reason: 'INSPECTION_SHARE_LINK_REVOKED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, inspectionId);
  }

  async getPublicByToken(token: string): Promise<PublicInspectionViewDto> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new NotFoundException('Handover link is invalid or has been revoked');
    }

    const inspection = await this.prisma.unitInspection.findUnique({
      where: { shareToken: trimmed },
      include: INSPECTION_DETAIL_INCLUDE,
    });
    if (!inspection || inspection.status !== InspectionStatus.FINALIZED) {
      throw new NotFoundException('Handover link is invalid or has been revoked');
    }

    if (
      inspection.shareTokenExpiresAt &&
      inspection.shareTokenExpiresAt.getTime() < Date.now()
    ) {
      throw new GoneException(
        'This handover link has expired; ask the landlord to generate a new link',
      );
    }

    return this.toPublicViewDto(inspection);
  }

  async acknowledgePublic(
    token: string,
    dto: AcknowledgeInspectionDto,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<PublicInspectionViewDto> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new NotFoundException('Handover link is invalid or has been revoked');
    }

    const existing = await this.prisma.unitInspection.findUnique({
      where: { shareToken: trimmed },
      include: INSPECTION_DETAIL_INCLUDE,
    });
    if (!existing || existing.status !== InspectionStatus.FINALIZED) {
      throw new NotFoundException('Handover link is invalid or has been revoked');
    }

    if (
      existing.shareTokenExpiresAt &&
      existing.shareTokenExpiresAt.getTime() < Date.now()
    ) {
      throw new GoneException(
        'This handover link has expired; ask the landlord to generate a new link',
      );
    }

    if (existing.tenantSignedAt) {
      throw new ConflictException(
        'This inspection has already been signed by the tenant',
      );
    }

    const signerName = dto.signerName.trim();
    if (signerName.length < 2) {
      throw new BadRequestException('Signer full name is required');
    }

    const parsedSignature = parseSignaturePngDataUrl(dto.signatureDataUrl);
    if (!parsedSignature.ok) {
      throw new BadRequestException(parsedSignature.message);
    }

    const comment =
      dto.comment && dto.comment.trim().length > 0 ? dto.comment.trim() : null;

    const uploaded = await this.attachmentsService.upload(
      existing.ownerId,
      AttachmentEntityType.INSPECTION,
      {
        originalname: 'tenant-signature.png',
        mimetype: 'image/png',
        size: parsedSignature.buffer.length,
        buffer: parsedSignature.buffer,
      },
      { bypassQuota: true },
    );

    const signedAt = new Date();
    const typeAr =
      existing.type === InspectionType.MOVE_IN
        ? 'محضر استلام'
        : existing.type === InspectionType.MOVE_OUT
          ? 'محضر تسليم'
          : 'فحص دوري';
    const typeEn =
      existing.type === InspectionType.MOVE_IN
        ? 'move-in inspection'
        : existing.type === InspectionType.MOVE_OUT
          ? 'move-out inspection'
          : 'periodic inspection';

    try {
      await this.prisma.$transaction(async (tx) => {
        const updated = await tx.unitInspection.updateMany({
          where: { id: existing.id, tenantSignedAt: null },
          data: {
            tenantSignedAt: signedAt,
            tenantSignerName: signerName,
            tenantSignoffComment: comment,
            tenantSignatureAttachmentId: uploaded.id,
            tenantSignerIp: meta.ipAddress?.slice(0, 64) ?? null,
            tenantSignerUserAgent: meta.userAgent?.slice(0, 255) ?? null,
          },
        });
        if (updated.count === 0) {
          throw new ConflictException(
            'This inspection has already been signed by the tenant',
          );
        }

        await this.auditLogs.record(
          {
            ownerId: existing.ownerId,
            actorUserId: null,
            entityType: 'INSPECTION',
            entityId: existing.id,
            action: AuditAction.UPDATE,
            afterSnapshot: {
              tenantSignedAt: signedAt.toISOString(),
              tenantSignerName: signerName,
              tenantSignatureAttachmentId: uploaded.id,
            },
            reason: 'INSPECTION_TENANT_SIGNED',
            ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
          },
          tx,
        );

        await tx.notification.create({
          data: {
            ownerId: existing.ownerId,
            type: NotificationType.INSPECTION_TENANT_SIGNED,
            titleAr: `وقّع المستأجر على ${typeAr} الوحدة ${existing.lease.unit.unitNumber}`,
            titleEn: `Tenant signed ${typeEn} for unit ${existing.lease.unit.unitNumber}`,
            bodyAr: `أقرّ ${signerName} ووقّع إلكترونياً على ${typeAr} الوحدة ${existing.lease.unit.unitNumber} (${existing.lease.property.name}).`,
            bodyEn: `${signerName} reviewed and digitally signed the ${typeEn} for unit ${existing.lease.unit.unitNumber} (${existing.lease.property.name}).`,
            entityType: 'LEASE',
            entityId: existing.leaseId,
          },
        });
      });
    } catch (error) {
      await this.attachmentsService
        .remove(existing.ownerId, uploaded.id)
        .catch(() => undefined);
      throw error;
    }

    const fresh = await this.prisma.unitInspection.findUnique({
      where: { id: existing.id },
      include: INSPECTION_DETAIL_INCLUDE,
    });
    if (!fresh) {
      throw new NotFoundException('Inspection not found');
    }
    return this.toPublicViewDto(fresh);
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

    const policy = evaluateInspectionDelete({
      status: existing.status as InspectionStatusValue,
      originalFinalizedAt: existing.originalFinalizedAt,
    });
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

    const depositSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
      (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
    );

    const comparison = buildInspectionComparison(
      moveInDetail,
      moveOutDetail,
      depositSummary.heldBalance,
    );

    // Enrich Move-Out rows with any MaintenanceRequest already created from that inspection item
    const moveOutItemIds = comparison.rows
      .map((r) => r.moveOutItemId)
      .filter((id): id is string => Boolean(id));
    if (moveOutItemIds.length > 0) {
      const linkedTickets = await this.prisma.maintenanceRequest.findMany({
        where: {
          ownerId,
          sourceInspectionItemId: { in: moveOutItemIds },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, sourceInspectionItemId: true },
      });
      const ticketByItemId = new Map<string, string>();
      for (const ticket of linkedTickets) {
        if (
          ticket.sourceInspectionItemId &&
          !ticketByItemId.has(ticket.sourceInspectionItemId)
        ) {
          ticketByItemId.set(ticket.sourceInspectionItemId, ticket.id);
        }
      }
      for (const row of comparison.rows) {
        if (row.moveOutItemId) {
          row.linkedMaintenanceRequestId =
            ticketByItemId.get(row.moveOutItemId) ?? null;
        }
      }
    }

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
