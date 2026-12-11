import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  PaginatedResponse,
  UnitAdministrativeStatus,
  UnitDetailDto,
  UnitDto,
  UnitType,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import { getTodayIsoInTimezone } from '../../common/utils/date.utils';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  deriveUnitOccupancy,
  toUnitLeaseBriefDto,
  type LeaseCandidateForOccupancy,
} from './domain/unit-occupancy';
import type { CreateUnitDto } from './dto/create-unit.dto';
import type { ListUnitsQueryDto } from './dto/list-units-query.dto';
import type { UpdateUnitDto } from './dto/update-unit.dto';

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

    const where: Prisma.UnitWhereInput = {
      ownerId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.administrativeStatus
        ? { administrativeStatus: query.administrativeStatus }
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

    const allMatchingUnits = await this.prisma.unit.findMany({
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
    });

    const mapped = allMatchingUnits.map((u) => this.mapUnitToDto(u, todayIso));
    const filtered = query.occupancyStatus
      ? mapped.filter((u) => u.occupancyStatus === query.occupancyStatus)
      : mapped;

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      data: paginated,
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
    });
    if (!existing) {
      throw new NotFoundException('Unit not found');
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
}
