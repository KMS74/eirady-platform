import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type PaginatedResponse,
  type PropertyDetailDto,
  type PropertyDto,
  type PropertyFinancialSummaryDto,
  type PropertyStatus,
  type PropertyType,
} from '@eirady/shared';
import { AuditAction, Prisma } from '@prisma/client';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
} from '@/common/utils/date.utils.js';
import { toMoneyString, ZERO_DECIMAL } from '@/common/utils/decimal.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import {
  deriveUnitOccupancy,
  type LeaseCandidateForOccupancy,
} from '@/modules/units/domain/unit-occupancy.js';
import { UnitsService } from '@/modules/units/units.service.js';
import type { CreatePropertyDto } from './dto/create-property.dto.js';
import type { ListPropertiesQueryDto } from './dto/list-properties-query.dto.js';
import type { UpdatePropertyDto } from './dto/update-property.dto.js';

interface PropertyWithUnitsForRollup {
  id: string;
  name: string;
  propertyType: string;
  address: string;
  city: string;
  district: string | null;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  units: Array<{
    id: string;
    administrativeStatus: string;
    leases: LeaseCandidateForOccupancy[];
  }>;
}

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly unitsService: UnitsService,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  private mapPropertyToDto(
    property: PropertyWithUnitsForRollup,
    todayIso: string,
  ): PropertyDto {
    const activeUnits = property.units.filter(
      (u) => u.administrativeStatus !== 'ARCHIVED',
    );
    let occupiedUnitsCount = 0;
    for (const unit of activeUnits) {
      const { occupancyStatus } = deriveUnitOccupancy(unit.leases, todayIso);
      if (occupancyStatus === 'OCCUPIED') {
        occupiedUnitsCount += 1;
      }
    }

    const totalUnitsCount = activeUnits.length;
    const vacantUnitsCount = Math.max(0, totalUnitsCount - occupiedUnitsCount);

    return {
      id: property.id,
      name: property.name,
      propertyType: property.propertyType as PropertyType,
      address: property.address,
      city: property.city,
      district: property.district,
      description: property.description,
      status: property.status as PropertyStatus,
      totalUnitsCount,
      occupiedUnitsCount,
      vacantUnitsCount,
      createdAt: property.createdAt.toISOString(),
      updatedAt: property.updatedAt.toISOString(),
    };
  }

  async create(
    ownerId: string,
    timezone: string,
    dto: CreatePropertyDto,
  ): Promise<PropertyDto> {
    const created = await this.prisma.$transaction(async (tx) => {
      await this.entitlementsService.assertCanCreateProperties(ownerId, 1, tx);

      const property = await tx.property.create({
        data: {
          ownerId,
          name: dto.name.trim(),
          propertyType: dto.propertyType,
          address: dto.address.trim(),
          city: dto.city.trim(),
          district:
            dto.district && dto.district.trim().length > 0
              ? dto.district.trim()
              : null,
          description:
            dto.description && dto.description.trim().length > 0
              ? dto.description.trim()
              : null,
          status: 'ACTIVE',
        },
        include: {
          units: {
            include: {
              leases: {
                where: { status: 'ACTIVE' },
                include: { tenant: { select: { fullName: true } } },
              },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'PROPERTY',
          entityId: property.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            name: property.name,
            propertyType: property.propertyType,
            city: property.city,
            status: property.status,
          },
        },
        tx,
      );

      return property;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapPropertyToDto(created, todayIso);
  }

  async findAll(
    ownerId: string,
    timezone: string,
    query: ListPropertiesQueryDto,
  ): Promise<PaginatedResponse<PropertyDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const statusFilter = query.status ?? 'ACTIVE';

    const where: Prisma.PropertyWhereInput = {
      ownerId,
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      ...(query.city && query.city.trim().length > 0
        ? { city: { equals: query.city.trim(), mode: 'insensitive' } }
        : {}),
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              { name: { contains: query.search.trim(), mode: 'insensitive' } },
              {
                address: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                district: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              { city: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, properties] = await Promise.all([
      this.prisma.property.count({ where }),
      this.prisma.property.findMany({
        where,
        include: {
          units: {
            include: {
              leases: {
                where: { status: 'ACTIVE' },
                include: { tenant: { select: { fullName: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const todayIso = getTodayIsoInTimezone(timezone);
    const data = properties.map((p) => this.mapPropertyToDto(p, todayIso));

    return {
      data,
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
    propertyId: string,
  ): Promise<PropertyDetailDto> {
    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, ownerId },
      include: {
        units: {
          include: {
            leases: {
              where: { status: 'ACTIVE' },
              include: { tenant: { select: { fullName: true } } },
              orderBy: { startDate: 'desc' },
            },
          },
          orderBy: { unitNumber: 'asc' },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    const baseDto = this.mapPropertyToDto(property, todayIso);
    const unitsDto = property.units.map((unit) =>
      this.unitsService.mapUnitToDto(
        {
          ...unit,
          property: { name: property.name },
        },
        todayIso,
      ),
    );

    const financialSummary = await this.calculatePropertyFinancialSummary(
      ownerId,
      propertyId,
      todayIso,
    );

    return {
      ...baseDto,
      units: unitsDto,
      financialSummary,
    };
  }

  async update(
    ownerId: string,
    timezone: string,
    propertyId: string,
    dto: UpdatePropertyDto,
  ): Promise<PropertyDto> {
    const existing = await this.prisma.property.findFirst({
      where: { id: propertyId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }

    if (dto.status === 'ARCHIVED' && existing.status !== 'ARCHIVED') {
      await this.assertNoActiveLeases(ownerId, propertyId);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.status === 'ACTIVE' && existing.status === 'ARCHIVED') {
        await this.entitlementsService.assertCanCreateProperties(
          ownerId,
          1,
          tx,
        );
        const nonArchivedUnitsCount = await tx.unit.count({
          where: {
            ownerId,
            propertyId,
            administrativeStatus: { not: 'ARCHIVED' },
          },
        });
        if (nonArchivedUnitsCount > 0) {
          await this.entitlementsService.assertCanCreateUnits(
            ownerId,
            nonArchivedUnitsCount,
            tx,
          );
        }
      }

      const property = await tx.property.update({
        where: { id: propertyId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.propertyType !== undefined
            ? { propertyType: dto.propertyType }
            : {}),
          ...(dto.address !== undefined ? { address: dto.address.trim() } : {}),
          ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
          ...(dto.district !== undefined
            ? {
                district:
                  dto.district && dto.district.trim().length > 0
                    ? dto.district.trim()
                    : null,
              }
            : {}),
          ...(dto.description !== undefined
            ? {
                description:
                  dto.description && dto.description.trim().length > 0
                    ? dto.description.trim()
                    : null,
              }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
        include: {
          units: {
            include: {
              leases: {
                where: { status: 'ACTIVE' },
                include: { tenant: { select: { fullName: true } } },
              },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'PROPERTY',
          entityId: property.id,
          action:
            dto.status === 'ARCHIVED' && existing.status !== 'ARCHIVED'
              ? AuditAction.ARCHIVE
              : AuditAction.UPDATE,
          beforeSnapshot: {
            name: existing.name,
            propertyType: existing.propertyType,
            city: existing.city,
            status: existing.status,
          },
          afterSnapshot: {
            name: property.name,
            propertyType: property.propertyType,
            city: property.city,
            status: property.status,
          },
        },
        tx,
      );

      return property;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    return this.mapPropertyToDto(updated, todayIso);
  }

  async archive(
    ownerId: string,
    timezone: string,
    propertyId: string,
  ): Promise<PropertyDto> {
    return this.update(ownerId, timezone, propertyId, { status: 'ARCHIVED' });
  }

  async restore(
    ownerId: string,
    timezone: string,
    propertyId: string,
  ): Promise<PropertyDto> {
    return this.update(ownerId, timezone, propertyId, { status: 'ACTIVE' });
  }

  private async assertNoActiveLeases(
    ownerId: string,
    propertyId: string,
  ): Promise<void> {
    const activeLeaseCount = await this.prisma.lease.count({
      where: {
        ownerId,
        propertyId,
        status: 'ACTIVE',
      },
    });
    if (activeLeaseCount > 0) {
      throw new ConflictException(
        'Cannot archive a property that has active leases',
      );
    }
  }

  private async calculatePropertyFinancialSummary(
    ownerId: string,
    propertyId: string,
    todayIso: string,
  ): Promise<PropertyFinancialSummaryDto> {
    const [yearStr, monthStr] = todayIso.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));
    const todayDate = parseIsoDateToUtcMidnight(todayIso);

    const [
      expectedAgg,
      collectedAgg,
      expensesAgg,
      dueSchedulesAgg,
      dueAllocationsAgg,
    ] = await Promise.all([
      this.prisma.rentSchedule.aggregate({
        where: {
          ownerId,
          isVoided: false,
          lease: { propertyId },
          dueDate: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amountDue: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          ownerId,
          status: 'POSTED',
          lease: { propertyId },
          paymentDate: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: {
          ownerId,
          propertyId,
          status: 'POSTED',
          expenseDate: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amount: true },
      }),
      this.prisma.rentSchedule.aggregate({
        where: {
          ownerId,
          isVoided: false,
          lease: { propertyId },
          dueDate: { lte: todayDate },
        },
        _sum: { amountDue: true },
      }),
      this.prisma.paymentAllocation.aggregate({
        where: {
          ownerId,
          isReversed: false,
          payment: { status: 'POSTED' },
          rentSchedule: {
            isVoided: false,
            lease: { propertyId },
            dueDate: { lte: todayDate },
          },
        },
        _sum: { amount: true },
      }),
    ]);

    const expected = expectedAgg._sum.amountDue ?? ZERO_DECIMAL;
    const collected = collectedAgg._sum.amount ?? ZERO_DECIMAL;
    const expenses = expensesAgg._sum.amount ?? ZERO_DECIMAL;
    const totalDueToDate = dueSchedulesAgg._sum.amountDue ?? ZERO_DECIMAL;
    const totalAllocatedToDate = dueAllocationsAgg._sum.amount ?? ZERO_DECIMAL;
    const outstanding = Prisma.Decimal.max(
      ZERO_DECIMAL,
      totalDueToDate.minus(totalAllocatedToDate),
    );
    const netCashFlow = collected.minus(expenses);

    return {
      currency: DEFAULT_CURRENCY,
      expectedRentCurrentMonth: toMoneyString(expected),
      collectedRentCurrentMonth: toMoneyString(collected),
      outstandingRentTotal: toMoneyString(outstanding),
      expensesCurrentMonth: toMoneyString(expenses),
      netCashFlowCurrentMonth: toMoneyString(netCashFlow),
    };
  }
}
