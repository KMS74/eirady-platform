import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type LeaseStatus,
  type PaginatedResponse,
  type SupportedCurrency,
  type TenantDetailDto,
  type TenantDto,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils.js';
import { toMoneyString, ZERO_DECIMAL } from '../../common/utils/decimal.utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import type { ListTenantsQueryDto } from './dto/list-tenants-query.dto.js';
import type { UpdateTenantDto } from './dto/update-tenant.dto.js';

@Injectable()
export class TenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async create(ownerId: string, dto: CreateTenantDto): Promise<TenantDto> {
    const tenant = await this.prisma.$transaction(async (tx) => {
      const created = await tx.tenant.create({
        data: {
          ownerId,
          fullName: dto.fullName.trim(),
          phone: dto.phone.trim(),
          email: dto.email ?? null,
          notes:
            dto.notes && dto.notes.trim().length > 0 ? dto.notes.trim() : null,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'TENANT',
          entityId: created.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            fullName: created.fullName,
            phone: created.phone,
            email: created.email,
          },
        },
        tx,
      );

      return created;
    });

    return {
      id: tenant.id,
      fullName: tenant.fullName,
      phone: tenant.phone,
      email: tenant.email,
      notes: tenant.notes,
      activeLeasesCount: 0,
      outstandingBalance: '0.00',
      currency: DEFAULT_CURRENCY,
      createdAt: tenant.createdAt.toISOString(),
      updatedAt: tenant.updatedAt.toISOString(),
    };
  }

  async findAll(
    ownerId: string,
    timezone: string,
    query: ListTenantsQueryDto,
  ): Promise<PaginatedResponse<TenantDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.TenantWhereInput = {
      ownerId,
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              {
                fullName: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                phone: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                email: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const [total, tenants] = await Promise.all([
      this.prisma.tenant.count({ where }),
      this.prisma.tenant.findMany({
        where,
        include: {
          _count: {
            select: {
              leases: {
                where: { status: 'ACTIVE' },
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
    const outstandingByTenant = await this.computeOutstandingByTenantIds(
      ownerId,
      tenants.map((t) => t.id),
      todayIso,
    );

    const data: TenantDto[] = tenants.map((tenant) => ({
      id: tenant.id,
      fullName: tenant.fullName,
      phone: tenant.phone,
      email: tenant.email,
      notes: tenant.notes,
      activeLeasesCount: tenant._count.leases,
      outstandingBalance: toMoneyString(
        outstandingByTenant.get(tenant.id) ?? ZERO_DECIMAL,
      ),
      currency: DEFAULT_CURRENCY,
      createdAt: tenant.createdAt.toISOString(),
      updatedAt: tenant.updatedAt.toISOString(),
    }));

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
    tenantId: string,
  ): Promise<TenantDetailDto> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId },
      include: {
        leases: {
          include: {
            property: { select: { id: true, name: true } },
            unit: { select: { id: true, unitNumber: true } },
          },
          orderBy: { startDate: 'desc' },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const todayIso = getTodayIsoInTimezone(timezone);
    const outstandingMap = await this.computeOutstandingByTenantIds(
      ownerId,
      [tenant.id],
      todayIso,
    );
    const activeLeasesCount = tenant.leases.filter(
      (l) => l.status === 'ACTIVE',
    ).length;

    return {
      id: tenant.id,
      fullName: tenant.fullName,
      phone: tenant.phone,
      email: tenant.email,
      notes: tenant.notes,
      activeLeasesCount,
      outstandingBalance: toMoneyString(
        outstandingMap.get(tenant.id) ?? ZERO_DECIMAL,
      ),
      currency: DEFAULT_CURRENCY,
      createdAt: tenant.createdAt.toISOString(),
      updatedAt: tenant.updatedAt.toISOString(),
      leases: tenant.leases.map((lease) => ({
        id: lease.id,
        tenantId: tenant.id,
        tenantName: tenant.fullName,
        propertyId: lease.property.id,
        propertyName: lease.property.name,
        unitId: lease.unit.id,
        unitNumber: lease.unit.unitNumber,
        startDate: toIsoDateString(lease.startDate),
        endDate: toIsoDateString(lease.endDate),
        monthlyRent: toMoneyString(lease.monthlyRent),
        currency: (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
        status: lease.status as LeaseStatus,
      })),
    };
  }

  async update(
    ownerId: string,
    timezone: string,
    tenantId: string,
    dto: UpdateTenantDto,
  ): Promise<TenantDto> {
    const existing = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Tenant not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.update({
        where: { id: tenantId },
        data: {
          ...(dto.fullName !== undefined
            ? { fullName: dto.fullName.trim() }
            : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
          ...(dto.email !== undefined ? { email: dto.email } : {}),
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
          _count: {
            select: {
              leases: { where: { status: 'ACTIVE' } },
            },
          },
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'TENANT',
          entityId: tenant.id,
          action: AuditAction.UPDATE,
          beforeSnapshot: {
            fullName: existing.fullName,
            phone: existing.phone,
            email: existing.email,
          },
          afterSnapshot: {
            fullName: tenant.fullName,
            phone: tenant.phone,
            email: tenant.email,
          },
        },
        tx,
      );

      return tenant;
    });

    const todayIso = getTodayIsoInTimezone(timezone);
    const outstandingMap = await this.computeOutstandingByTenantIds(
      ownerId,
      [updated.id],
      todayIso,
    );

    return {
      id: updated.id,
      fullName: updated.fullName,
      phone: updated.phone,
      email: updated.email,
      notes: updated.notes,
      activeLeasesCount: updated._count.leases,
      outstandingBalance: toMoneyString(
        outstandingMap.get(updated.id) ?? ZERO_DECIMAL,
      ),
      currency: DEFAULT_CURRENCY,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  private async computeOutstandingByTenantIds(
    ownerId: string,
    tenantIds: string[],
    todayIso: string,
  ): Promise<Map<string, Prisma.Decimal>> {
    const result = new Map<string, Prisma.Decimal>();
    if (tenantIds.length === 0) {
      return result;
    }

    const todayDate = parseIsoDateToUtcMidnight(todayIso);

    const [dueByTenant, allocations] = await Promise.all([
      this.prisma.rentSchedule.groupBy({
        by: ['tenantId'],
        where: {
          ownerId,
          tenantId: { in: tenantIds },
          isVoided: false,
          dueDate: { lte: todayDate },
        },
        _sum: { amountDue: true },
      }),
      this.prisma.paymentAllocation.findMany({
        where: {
          ownerId,
          isReversed: false,
          payment: { status: 'POSTED' },
          rentSchedule: {
            tenantId: { in: tenantIds },
            isVoided: false,
            dueDate: { lte: todayDate },
          },
        },
        select: {
          amount: true,
          rentSchedule: {
            select: { tenantId: true },
          },
        },
      }),
    ]);

    const allocatedByTenant = new Map<string, Prisma.Decimal>();
    for (const alloc of allocations) {
      const tid = alloc.rentSchedule.tenantId;
      const prev = allocatedByTenant.get(tid) ?? ZERO_DECIMAL;
      allocatedByTenant.set(tid, prev.plus(alloc.amount));
    }

    for (const row of dueByTenant) {
      const due = row._sum.amountDue ?? ZERO_DECIMAL;
      const allocated = allocatedByTenant.get(row.tenantId) ?? ZERO_DECIMAL;
      result.set(
        row.tenantId,
        Prisma.Decimal.max(ZERO_DECIMAL, due.minus(allocated)),
      );
    }

    return result;
  }
}
