import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  DeleteUnitResponseDto,
  DuplicateUnitsResponseDto,
  PaginatedResponse,
  UnitAdministrativeStatus,
  UnitDetailDto,
  UnitDto,
  UnitType,
} from '@eirady/shared';
import { AuditAction, Prisma } from '@prisma/client';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
} from '@/common/utils/date.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import {
  deriveUnitOccupancy,
  toUnitLeaseBriefDto,
  type LeaseCandidateForOccupancy,
} from './domain/unit-occupancy.js';
import { evaluateUnitDeletionEligibility } from './domain/unit-deletion.js';
import {
  normalizeDuplicateUnitCopies,
  normalizeFloorValue,
} from './domain/unit-duplication.js';
import type { CreateUnitDto } from './dto/create-unit.dto.js';
import type { DuplicateUnitDto } from './dto/duplicate-unit.dto.js';
import type { ListUnitsQueryDto } from './dto/list-units-query.dto.js';
import type { UpdateUnitDto } from './dto/update-unit.dto.js';

interface UnitWithRelations {
  id: string;
  propertyId: string;
  property?: { name: string };
  unitNumber: string;
  floor: string | null;
  unitType: string;
  areaSqm: Prisma.Decimal | null;
  notes: string | null;
  administrativeStatus: string;
  createdAt: Date;
  updatedAt: Date;
  leases: LeaseCandidateForOccupancy[];
}

@Injectable()
export class UnitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  mapUnitToDto(unit: UnitWithRelations, todayIso: string): UnitDto {
    const { occupancyStatus, activeLease } = deriveUnitOccupancy(
      unit.leases,
      todayIso,
    );

    return {
      id: unit.id,
      propertyId: unit.propertyId,
      ...(unit.property ? { propertyName: unit.property.name } : {}),
      unitNumber: unit.unitNumber,
      floor: unit.floor,
      unitType: unit.unitType as UnitType,
      areaSqm: unit.areaSqm ? unit.areaSqm.toFixed(2) : null,
      notes: unit.notes,
      administrativeStatus:
        unit.administrativeStatus as UnitAdministrativeStatus,
      occupancyStatus,
      activeLease,
      createdAt: unit.createdAt.toISOString(),
      updatedAt: unit.updatedAt.toISOString(),
    };
  }

  async create(
    ownerId: string,
    timezone: string,
    dto: CreateUnitDto,
  ): Promise<UnitDto> {
    const property = await this.prisma.property.findFirst({
      where: { id: dto.propertyId, ownerId },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const isCreatingActive = (dto.administrativeStatus ?? 'ACTIVE') !== 'ARCHIVED';
    if (isCreatingActive && property.status === 'ARCHIVED') {
      throw new ConflictException(
        'Cannot create an active unit inside an archived property',
      );
    }

    const trimmedUnitNumber = dto.unitNumber.trim();
    const duplicate = await this.prisma.unit.findUnique({
      where: {
        propertyId_unitNumber: {
          propertyId: dto.propertyId,
          unitNumber: trimmedUnitNumber,
        },
      },
    });
    if (duplicate) {
      throw new ConflictException(
        `Unit "${trimmedUnitNumber}" already exists in this property`,
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      if (isCreatingActive) {
        await this.entitlementsService.assertCanCreateUnits(ownerId, 1, tx);
      }

      const unit = await tx.unit.create({
        data: {
          ownerId,
          propertyId: dto.propertyId,
          unitNumber: trimmedUnitNumber,
          floor:
            dto.floor && dto.floor.trim().length > 0 ? dto.floor.trim() : null,
          unitType: dto.unitType,
          areaSqm:
            dto.areaSqm !== undefined
              ? new Prisma.Decimal(dto.areaSqm)
              : null,
          notes:
            dto.notes && dto.notes.trim().length > 0 ? dto.notes.trim() : null,
          administrativeStatus: dto.administrativeStatus ?? 'ACTIVE',
        },
        include: {
          property: { select: { name: true } },
          leases: {
            include: { tenant: { select: { fullName: true } } },
            orderBy: { startDate: 'desc' },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'UNIT',
          entityId: unit.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            propertyId: unit.propertyId,
            unitNumber: unit.unitNumber,
            unitType: unit.unitType,
            administrativeStatus: unit.administrativeStatus,
          },
        },
        tx,
      );

      return unit;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapUnitToDto(created, todayIso);
  }

  async findAll(
    ownerId: string,
    timezone: string,
    query: ListUnitsQueryDto,
  ): Promise<PaginatedResponse<UnitDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const todayIso = getTodayIsoInTimezone(timezone);
    const todayDate = parseIsoDateToUtcMidnight(todayIso);

    const activeOccupancyLeaseFilter: Prisma.LeaseWhereInput = {
      status: 'ACTIVE',
      startDate: { lte: todayDate },
      endDate: { gte: todayDate },
      OR: [{ terminatedAt: null }, { terminatedAt: { gte: todayDate } }],
    };

    const where: Prisma.UnitWhereInput = {
      ownerId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.administrativeStatus
        ? { administrativeStatus: query.administrativeStatus }
        : {}),
      ...(query.occupancyStatus === 'OCCUPIED'
        ? { leases: { some: activeOccupancyLeaseFilter } }
        : query.occupancyStatus === 'VACANT'
          ? { leases: { none: activeOccupancyLeaseFilter } }
          : {}),
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              {
                unitNumber: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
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

    const [total, pageUnits] = await Promise.all([
      this.prisma.unit.count({ where }),
      this.prisma.unit.findMany({
        where,
        include: {
          property: { select: { name: true } },
          leases: {
            where: { status: 'ACTIVE' },
            include: { tenant: { select: { fullName: true } } },
            orderBy: { startDate: 'desc' },
          },
        },
        orderBy: [{ property: { name: 'asc' } }, { unitNumber: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: pageUnits.map((u) => this.mapUnitToDto(u, todayIso)),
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
    unitId: string,
  ): Promise<UnitDetailDto> {
    const unit = await this.prisma.unit.findFirst({
      where: { id: unitId, ownerId },
      include: {
        property: { select: { name: true } },
        leases: {
          include: { tenant: { select: { fullName: true } } },
          orderBy: { startDate: 'desc' },
        },
      },
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    const baseDto = this.mapUnitToDto(unit, todayIso);

    return {
      ...baseDto,
      leases: unit.leases.map((lease) => toUnitLeaseBriefDto(lease)),
    };
  }

  async update(
    ownerId: string,
    timezone: string,
    unitId: string,
    dto: UpdateUnitDto,
  ): Promise<UnitDto> {
    const existing = await this.prisma.unit.findFirst({
      where: { id: unitId, ownerId },
      include: { property: { select: { status: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Unit not found');
    }

    const isActivatingArchivedUnit =
      existing.administrativeStatus === 'ARCHIVED' &&
      dto.administrativeStatus !== undefined &&
      dto.administrativeStatus !== 'ARCHIVED';
    if (isActivatingArchivedUnit && existing.property.status === 'ARCHIVED') {
      throw new ConflictException(
        'Cannot activate a unit inside an archived property',
      );
    }

    const nextUnitNumber =
      dto.unitNumber !== undefined
        ? dto.unitNumber.trim()
        : existing.unitNumber;

    if (nextUnitNumber !== existing.unitNumber) {
      const duplicate = await this.prisma.unit.findUnique({
        where: {
          propertyId_unitNumber: {
            propertyId: existing.propertyId,
            unitNumber: nextUnitNumber,
          },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `Unit "${nextUnitNumber}" already exists in this property`,
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (isActivatingArchivedUnit) {
        await this.entitlementsService.assertCanCreateUnits(ownerId, 1, tx);
      }

      const unit = await tx.unit.update({
        where: { id: unitId },
        data: {
          ...(dto.unitNumber !== undefined
            ? { unitNumber: nextUnitNumber }
            : {}),
          ...(dto.floor !== undefined
            ? {
                floor:
                  dto.floor && dto.floor.trim().length > 0
                    ? dto.floor.trim()
                    : null,
              }
            : {}),
          ...(dto.unitType !== undefined ? { unitType: dto.unitType } : {}),
          ...(dto.areaSqm !== undefined
            ? {
                areaSqm:
                  dto.areaSqm !== null ? new Prisma.Decimal(dto.areaSqm) : null,
              }
            : {}),
          ...(dto.notes !== undefined
            ? {
                notes:
                  dto.notes && dto.notes.trim().length > 0
                    ? dto.notes.trim()
                    : null,
              }
            : {}),
          ...(dto.administrativeStatus !== undefined
            ? { administrativeStatus: dto.administrativeStatus }
            : {}),
        },
        include: {
          property: { select: { name: true } },
          leases: {
            where: { status: 'ACTIVE' },
            include: { tenant: { select: { fullName: true } } },
            orderBy: { startDate: 'desc' },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'UNIT',
          entityId: unit.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            unitNumber: existing.unitNumber,
            unitType: existing.unitType,
            administrativeStatus: existing.administrativeStatus,
          },
          afterSnapshot: {
            unitNumber: unit.unitNumber,
            unitType: unit.unitType,
            administrativeStatus: unit.administrativeStatus,
          },
        },
        tx,
      );

      return unit;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapUnitToDto(updated, todayIso);
  }

  async duplicate(
    ownerId: string,
    timezone: string,
    sourceUnitId: string,
    dto: DuplicateUnitDto,
  ): Promise<DuplicateUnitsResponseDto> {
    const sourceUnit = await this.prisma.unit.findFirst({
      where: { id: sourceUnitId, ownerId },
      include: { property: { select: { status: true } } },
    });
    if (!sourceUnit) {
      throw new NotFoundException('Unit not found');
    }

    const targetPropertyId = dto.propertyId ?? sourceUnit.propertyId;
    let targetPropertyStatus = sourceUnit.property.status;
    if (targetPropertyId !== sourceUnit.propertyId) {
      const targetProperty = await this.prisma.property.findFirst({
        where: { id: targetPropertyId, ownerId },
      });
      if (!targetProperty) {
        throw new NotFoundException('Property not found');
      }
      targetPropertyStatus = targetProperty.status;
    }

    const defaultFloor =
      dto.floor !== undefined
        ? normalizeFloorValue(dto.floor)
        : sourceUnit.floor;

    const { normalized, duplicatesInBatch, hasEmpty } =
      normalizeDuplicateUnitCopies({
        copies: dto.copies,
        unitNumbers: dto.unitNumbers,
        defaultFloor,
      });

    if (hasEmpty || normalized.length === 0) {
      throw new BadRequestException('Unit numbers must not be empty');
    }

    if (duplicatesInBatch.length > 0) {
      throw new BadRequestException(
        `Duplicate unit numbers in request: ${duplicatesInBatch.join(', ')}`,
      );
    }

    const isDuplicatingActive = sourceUnit.administrativeStatus !== 'ARCHIVED';
    if (isDuplicatingActive && targetPropertyStatus === 'ARCHIVED') {
      throw new ConflictException(
        'Cannot duplicate an active unit into an archived property',
      );
    }

    const existingConflicts = await this.prisma.unit.findMany({
      where: {
        propertyId: targetPropertyId,
        unitNumber: { in: normalized.map((item) => item.unitNumber) },
      },
      select: { unitNumber: true },
    });

    const [firstConflict] = existingConflicts;
    if (existingConflicts.length === 1 && firstConflict) {
      throw new ConflictException(
        `Unit "${firstConflict.unitNumber}" already exists in this property`,
      );
    }
    if (existingConflicts.length > 1) {
      const conflictNumbers = existingConflicts
        .map((c) => c.unitNumber)
        .join(', ');
      throw new ConflictException(
        `Units already exist in this property: ${conflictNumbers}`,
      );
    }

    const createdUnits = await this.prisma.$transaction(async (tx) => {
      if (isDuplicatingActive) {
        await this.entitlementsService.assertCanCreateUnits(
          ownerId,
          normalized.length,
          tx,
        );
      }

      // Batch insert all duplicated units + audit logs in 2 SQL statements (H4)
      const inserted = await tx.unit.createManyAndReturn({
        data: normalized.map((item) => ({
          ownerId,
          propertyId: targetPropertyId,
          unitNumber: item.unitNumber,
          floor: item.floor,
          unitType: sourceUnit.unitType,
          areaSqm: sourceUnit.areaSqm,
          notes: sourceUnit.notes,
          administrativeStatus: sourceUnit.administrativeStatus,
        })),
        include: {
          property: { select: { name: true } },
        },
      });

      await tx.auditLog.createMany({
        data: inserted.map((unit) => ({
          ownerId,
          actorUserId: ownerId,
          entityType: 'UNIT',
          entityId: unit.id,
          action: AuditAction.CREATE,
          reason: `Duplicated from unit "${sourceUnit.unitNumber}"`,
          afterSnapshot: {
            propertyId: unit.propertyId,
            unitNumber: unit.unitNumber,
            floor: unit.floor,
            unitType: unit.unitType,
            administrativeStatus: unit.administrativeStatus,
            duplicatedFromUnitId: sourceUnit.id,
          },
        })),
      });

      return inserted.map(
        (unit): UnitWithRelations => ({
          ...unit,
          leases: [],
        }),
      );
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    const data = createdUnits.map((u) => this.mapUnitToDto(u, todayIso));

    return {
      data,
      count: data.length,
    };
  }

  async remove(
    ownerId: string,
    unitId: string,
  ): Promise<DeleteUnitResponseDto> {
    const existing = await this.prisma.unit.findFirst({
      where: { id: unitId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Unit not found');
    }

    await this.prisma.$transaction(async (tx) => {
      const [
        activeLeasesCount,
        draftLeasesCount,
        historicalLeasesCount,
        rentSchedulesCount,
        expensesCount,
        inspectionsCount,
        maintenanceRequestsCount,
      ] = await Promise.all([
        tx.lease.count({ where: { ownerId, unitId, status: 'ACTIVE' } }),
        tx.lease.count({ where: { ownerId, unitId, status: 'DRAFT' } }),
        tx.lease.count({
          where: {
            ownerId,
            unitId,
            status: { in: ['EXPIRED', 'TERMINATED'] },
          },
        }),
        tx.rentSchedule.count({ where: { ownerId, unitId } }),
        tx.expense.count({ where: { ownerId, unitId } }),
        tx.unitInspection.count({ where: { ownerId, unitId } }),
        tx.maintenanceRequest.count({ where: { ownerId, unitId } }),
      ]);

      const eligibility = evaluateUnitDeletionEligibility({
        activeLeasesCount,
        draftLeasesCount,
        historicalLeasesCount,
        rentSchedulesCount,
        expensesCount,
        inspectionsCount,
        maintenanceRequestsCount,
      });

      if (!eligibility.allowed) {
        throw new ConflictException(eligibility.message);
      }

      await tx.unit.delete({
        where: { id: unitId },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'UNIT',
          entityId: unitId,
          action: AuditAction.DELETE,
          beforeSnapshot: {
            propertyId: existing.propertyId,
            unitNumber: existing.unitNumber,
            floor: existing.floor,
            unitType: existing.unitType,
            areaSqm: existing.areaSqm ? existing.areaSqm.toFixed(2) : null,
            administrativeStatus: existing.administrativeStatus,
            notes: existing.notes,
          },
        },
        tx,
      );
    });

    return {
      id: unitId,
      deleted: true,
    };
  }
}
