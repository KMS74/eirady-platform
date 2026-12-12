import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  DEFAULT_TIMEZONE,
  type NotificationDto,
  type NotificationScanResultDto,
  type NotificationsListResponseDto,
  type NotificationType,
} from '@pms/shared';
import Decimal from 'decimal.js';
import {
  getTodayIsoInTimezone,
  toIsoDateString,
} from '../../common/utils/date.utils';
import { ZERO_DECIMAL } from '../../common/utils/decimal.utils';
import { PrismaService } from '../../database/prisma.service';
import { buildScheduleNotificationDrafts } from './domain/notification-generator';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listForOwner(
    ownerId: string,
    options: { unreadOnly?: boolean; limit?: number } = {},
  ): Promise<NotificationsListResponseDto> {
    const take = Math.min(Math.max(options.limit ?? 30, 1), 100);

    const [unreadCount, rows] = await Promise.all([
      this.prisma.notification.count({
        where: { ownerId, readAt: null },
      }),
      this.prisma.notification.findMany({
        where: {
          ownerId,
          ...(options.unreadOnly ? { readAt: null } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take,
      }),
    ]);

    return {
      unreadCount,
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

  async markAllAsRead(ownerId: string): Promise<{ updatedCount: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { ownerId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updatedCount: result.count };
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

    const schedules = await this.prisma.rentSchedule.findMany({
      where: {
        ownerId,
        isVoided: false,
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
    });

    const drafts = buildScheduleNotificationDrafts(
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

    if (drafts.length === 0) {
      return {
        createdCount: 0,
        checkedSchedulesCount: schedules.length,
        asOfDate: todayIso,
      };
    }

    const existingRows = await this.prisma.notification.findMany({
      where: {
        ownerId,
        entityType: 'RENT_SCHEDULE',
        entityId: { in: drafts.map((d) => d.entityId) },
      },
      select: { type: true, entityId: true },
    });

    const existingKeys = new Set(
      existingRows.map((r) => `${r.type}:${r.entityId ?? ''}`),
    );

    const newDrafts = drafts.filter(
      (d) => !existingKeys.has(`${d.type}:${d.entityId}`),
    );

    if (newDrafts.length > 0) {
      await this.prisma.notification.createMany({
        data: newDrafts.map((d) => ({
          ownerId,
          type: d.type,
          entityType: d.entityType,
          entityId: d.entityId,
          titleAr: d.titleAr,
          titleEn: d.titleEn,
          bodyAr: d.bodyAr,
          bodyEn: d.bodyEn,
        })),
      });
    }

    return {
      createdCount: newDrafts.length,
      checkedSchedulesCount: schedules.length,
      asOfDate: todayIso,
    };
  }

  async scanAndGenerateForAllOwners(): Promise<{
    ownersProcessed: number;
    notificationsCreated: number;
  }> {
    const owners = await this.prisma.user.findMany({
      select: { id: true },
    });

    let notificationsCreated = 0;
    for (const owner of owners) {
      try {
        const result = await this.scanAndGenerateForOwner(owner.id);
        notificationsCreated += result.createdCount;
      } catch (error) {
        this.logger.error(
          `Failed scanning notifications for owner ${owner.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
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
