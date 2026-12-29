import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  DEFAULT_TIMEZONE,
  NotificationCategory,
  NotificationType,
  type NotificationDto,
  type NotificationScanResultDto,
  type NotificationsListResponseDto,
  type RentEscalationType,
  type RentRoundingMode,
} from '@pms/shared';
import type { Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils.js';
import { ZERO_DECIMAL } from '../../common/utils/decimal.utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  buildEscalationNotificationDrafts,
  buildScheduleNotificationDrafts,
} from './domain/notification-generator.js';

const RENT_NOTIFICATION_TYPES: string[] = [
  NotificationType.RENT_DUE_SOON,
  NotificationType.RENT_DUE_TODAY,
  NotificationType.RENT_OVERDUE,
  NotificationType.RENT_ESCALATION_UPCOMING,
];

const BILLING_NOTIFICATION_TYPES: string[] = [
  NotificationType.SUBSCRIPTION_TRIAL_ENDING,
  NotificationType.SUBSCRIPTION_TRIAL_EXPIRED,
  NotificationType.SUBSCRIPTION_RENEWAL_DUE,
  NotificationType.SUBSCRIPTION_PAST_DUE,
  NotificationType.SUBSCRIPTION_EXPIRED,
  NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED,
];

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listForOwner(
    ownerId: string,
    options: {
      unreadOnly?: boolean;
      category?: NotificationCategory;
      search?: string;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<NotificationsListResponseDto> {
    const take = Math.min(Math.max(options.limit ?? 30, 1), 100);
    const skip = Math.max(options.offset ?? 0, 0);
    const trimmedSearch = options.search?.trim();

    const where: Prisma.NotificationWhereInput = {
      ownerId,
      ...(options.unreadOnly ? { readAt: null } : {}),
      ...(options.category === NotificationCategory.RENT
        ? { type: { in: RENT_NOTIFICATION_TYPES } }
        : options.category === NotificationCategory.BILLING
          ? { type: { in: BILLING_NOTIFICATION_TYPES } }
          : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { titleAr: { contains: trimmedSearch, mode: 'insensitive' } },
              { titleEn: { contains: trimmedSearch, mode: 'insensitive' } },
              { bodyAr: { contains: trimmedSearch, mode: 'insensitive' } },
              { bodyEn: { contains: trimmedSearch, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [unreadCount, totalCount, rows] = await Promise.all([
      this.prisma.notification.count({
        where: { ownerId, readAt: null },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);

    return {
      unreadCount,
      totalCount,
      items: rows.map((row) => this.toDto(row)),
    };
  }

  async markAsRead(
    ownerId: string,
    notificationId: string,
  ): Promise<NotificationDto> {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, ownerId },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    if (existing.readAt) {
      return this.toDto(existing);
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });

    return this.toDto(updated);
  }

  async markAsUnread(
    ownerId: string,
    notificationId: string,
  ): Promise<NotificationDto> {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, ownerId },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    if (existing.readAt === null) {
      return this.toDto(existing);
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: null },
    });

    return this.toDto(updated);
  }

  async markAllAsRead(ownerId: string): Promise<{ updatedCount: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { ownerId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updatedCount: result.count };
  }

  async remove(
    ownerId: string,
    notificationId: string,
  ): Promise<{ deleted: true }> {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, ownerId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: { id: existing.id },
    });

    return { deleted: true };
  }

  async clearRead(ownerId: string): Promise<{ deletedCount: number }> {
    const result = await this.prisma.notification.deleteMany({
      where: { ownerId, readAt: { not: null } },
    });
    return { deletedCount: result.count };
  }

  /**
   * Idempotently scans an owner's non-voided rent schedules and inserts alerts for
   * due-soon (3d), due-today, and overdue schedules without creating duplicates.
   */
  async scanAndGenerateForOwner(
    ownerId: string,
    asOfDateOverride?: string,
  ): Promise<NotificationScanResultDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { timezone: true },
    });
    const todayIso =
      asOfDateOverride ??
      getTodayIsoInTimezone(user?.timezone ?? DEFAULT_TIMEZONE);

    const dueSoonCutoffDate = new Date(
      parseIsoDateToUtcMidnight(todayIso).getTime() + 3 * 86_400_000,
    );

    const [schedules, escalatingLeases] = await Promise.all([
      this.prisma.rentSchedule.findMany({
        where: {
          ownerId,
          isVoided: false,
          dueDate: { lte: dueSoonCutoffDate },
        },
        include: {
          tenant: { select: { fullName: true } },
          lease: {
            select: {
              property: { select: { name: true } },
            },
          },
          unit: { select: { unitNumber: true } },
          allocations: {
            where: {
              isReversed: false,
              payment: { status: 'POSTED' },
            },
            select: { amount: true },
          },
        },
      }),
      this.prisma.lease.findMany({
        where: {
          ownerId,
          status: 'ACTIVE',
          escalationType: { not: 'NONE' },
        },
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
          tenant: { select: { fullName: true } },
          rentAmendments: {
            orderBy: { effectiveFromPeriodStart: 'asc' },
            select: {
              effectiveFromPeriodStart: true,
              previousRent: true,
              newRent: true,
            },
          },
        },
      }),
    ]);

    const scheduleDrafts = buildScheduleNotificationDrafts(
      schedules.map((s) => ({
        scheduleId: s.id,
        leaseId: s.leaseId,
        tenantName: s.tenant.fullName,
        propertyName: s.lease.property.name,
        unitNumber: s.unit.unitNumber,
        dueDateIso: toIsoDateString(s.dueDate),
        amountDue: s.amountDue.toFixed(2),
        validAllocated: s.allocations.reduce(
          (acc, a) => acc.plus(new Decimal(a.amount.toFixed(2))),
          ZERO_DECIMAL,
        ),
        isVoided: s.isVoided,
      })),
      todayIso,
      3,
    );

    const escalationDrafts = buildEscalationNotificationDrafts(
      escalatingLeases.map((lease) => {
        const firstAmendment = lease.rentAmendments[0];
        const baseMonthlyRent = firstAmendment
          ? firstAmendment.previousRent.toFixed(2)
          : lease.monthlyRent.toFixed(2);
        return {
          leaseId: lease.id,
          tenantName: lease.tenant.fullName,
          propertyName: lease.property.name,
          unitNumber: lease.unit.unitNumber,
          startDateIso: toIsoDateString(lease.startDate),
          endDateIso: toIsoDateString(lease.endDate),
          baseMonthlyRent,
          escalationType: lease.escalationType as RentEscalationType,
          escalationValue: lease.escalationValue
            ? lease.escalationValue.toFixed(2)
            : null,
          escalationIntervalMonths: lease.escalationIntervalMonths,
          escalationRounding: lease.escalationRounding as RentRoundingMode,
          amendments: lease.rentAmendments.map((a) => ({
            effectiveFromPeriodStartIso: toIsoDateString(
              a.effectiveFromPeriodStart,
            ),
            newRent: a.newRent.toFixed(2),
          })),
        };
      }),
      todayIso,
      30,
    );

    if (scheduleDrafts.length === 0 && escalationDrafts.length === 0) {
      return {
        createdCount: 0,
        checkedSchedulesCount: schedules.length,
        asOfDate: todayIso,
      };
    }

    const [existingScheduleRows, existingLeaseRows] = await Promise.all([
      scheduleDrafts.length > 0
        ? this.prisma.notification.findMany({
            where: {
              ownerId,
              entityType: 'RENT_SCHEDULE',
              entityId: { in: scheduleDrafts.map((d) => d.entityId) },
            },
            select: { type: true, entityId: true },
          })
        : Promise.resolve([]),
      escalationDrafts.length > 0
        ? this.prisma.notification.findMany({
            where: {
              ownerId,
              type: NotificationType.RENT_ESCALATION_UPCOMING,
              entityType: 'LEASE',
              entityId: { in: escalationDrafts.map((d) => d.entityId) },
            },
            select: { type: true, entityId: true, bodyEn: true },
          })
        : Promise.resolve([]),
    ]);

    const existingScheduleKeys = new Set(
      existingScheduleRows.map((r) => `${r.type}:${r.entityId ?? ''}`),
    );

    const newScheduleDrafts = scheduleDrafts.filter(
      (d) => !existingScheduleKeys.has(`${d.type}:${d.entityId}`),
    );

    const newEscalationDrafts = escalationDrafts.filter((d) => {
      const token = d.dedupeToken ?? '';
      return !existingLeaseRows.some(
        (row) =>
          row.entityId === d.entityId &&
          (token ? row.bodyEn.includes(token) : true),
      );
    });

    const newDrafts = [
      ...newScheduleDrafts.map((d) => ({
        ...d,
        computedDedupeKey: `${d.type}:${d.entityId}`,
      })),
      ...newEscalationDrafts.map((d) => ({
        ...d,
        computedDedupeKey: `${d.type}:${d.entityId}:${d.dedupeToken ?? ''}`,
      })),
    ];

    let createdCount = 0;
    if (newDrafts.length > 0) {
      const inserted = await this.prisma.notification.createMany({
        data: newDrafts.map((d) => ({
          ownerId,
          type: d.type,
          entityType: d.entityType,
          entityId: d.entityId,
          dedupeKey: d.computedDedupeKey,
          titleAr: d.titleAr,
          titleEn: d.titleEn,
          bodyAr: d.bodyAr,
          bodyEn: d.bodyEn,
        })),
        skipDuplicates: true,
      });
      createdCount = inserted.count;
    }

    return {
      createdCount,
      checkedSchedulesCount: schedules.length,
      asOfDate: todayIso,
    };
  }

  async scanAndGenerateForAllOwners(): Promise<{
    ownersProcessed: number;
    notificationsCreated: number;
  }> {
    // Only scan owners who have at least one potentially alertable schedule or escalating active lease (L3)
    const utcHorizonDate = new Date(Date.now() + 4 * 86_400_000);
    const owners = await this.prisma.user.findMany({
      where: {
        OR: [
          {
            rentSchedules: {
              some: {
                isVoided: false,
                dueDate: { lte: utcHorizonDate },
              },
            },
          },
          {
            leases: {
              some: {
                status: 'ACTIVE',
                escalationType: { not: 'NONE' },
              },
            },
          },
        ],
      },
      select: { id: true },
    });

    let notificationsCreated = 0;
    const CHUNK_SIZE = 5;
    for (let i = 0; i < owners.length; i += CHUNK_SIZE) {
      const chunk = owners.slice(i, i + CHUNK_SIZE);
      const results = await Promise.allSettled(
        chunk.map((owner) => this.scanAndGenerateForOwner(owner.id)),
      );
      results.forEach((outcome, idx) => {
        if (outcome.status === 'fulfilled') {
          notificationsCreated += outcome.value.createdCount;
        } else {
          const ownerId = chunk[idx]?.id ?? 'unknown';
          this.logger.error(
            `Failed scanning notifications for owner ${ownerId}`,
            outcome.reason instanceof Error
              ? outcome.reason.stack
              : String(outcome.reason),
          );
        }
      });
    }

    return {
      ownersProcessed: owners.length,
      notificationsCreated,
    };
  }

  private toDto(row: {
    id: string;
    type: string;
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    entityType: string | null;
    entityId: string | null;
    readAt: Date | null;
    createdAt: Date;
  }): NotificationDto {
    return {
      id: row.id,
      type: row.type as NotificationType,
      titleAr: row.titleAr,
      titleEn: row.titleEn,
      bodyAr: row.bodyAr,
      bodyEn: row.bodyEn,
      entityType: row.entityType,
      entityId: row.entityId,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
