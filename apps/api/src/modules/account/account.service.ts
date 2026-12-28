import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type AccountDeletionStatusDto,
  DEFAULT_LOCALE,
  SubscriptionStatus,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@pms/shared';
import { AuditAction } from '@prisma/client';
import type { Archiver } from 'archiver';
import * as argon2 from 'argon2';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const createArchive = require('archiver') as (
  format: 'zip',
  options?: { zlib?: { level?: number } },
) => Archiver;
import { createHash } from 'crypto';
import type { Response } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MailService } from '../mail/mail.service';
import { serializeToCsv } from './csv-serializer';
import type { RequestAccountDeletionDto } from './dto/request-deletion.dto';

export const ACCOUNT_DELETION_GRACE_DAYS = 14;
const ALLOWED_CONFIRMATIONS = new Set(['DELETE', 'حذف']);

export interface AccountActionMeta {
  currentRefreshToken?: string;
  ipAddress?: string;
}

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
    private readonly mailService: MailService,
  ) {}

  async streamFullExportZip(ownerId: string, res: Response): Promise<void> {
    const [
      properties,
      units,
      tenants,
      leases,
      rentSchedules,
      payments,
      paymentAllocations,
      depositTransactions,
      expenses,
      unitInspections,
      inspectionItems,
      inspectionAddendums,
      maintenanceRequests,
      billingInvoices,
      attachments,
    ] = await Promise.all([
      this.prisma.property.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.unit.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.tenant.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.lease.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.rentSchedule.findMany({
        where: { ownerId },
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: { ownerId },
        orderBy: { paymentDate: 'asc' },
      }),
      this.prisma.paymentAllocation.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.depositTransaction.findMany({
        where: { ownerId },
        orderBy: { transactionDate: 'asc' },
      }),
      this.prisma.expense.findMany({
        where: { ownerId },
        orderBy: { expenseDate: 'asc' },
      }),
      this.prisma.unitInspection.findMany({
        where: { ownerId },
        orderBy: { inspectedAt: 'asc' },
      }),
      this.prisma.inspectionItem.findMany({
        where: { ownerId },
        orderBy: [{ inspectionId: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.inspectionAddendum.findMany({
        where: { ownerId },
        orderBy: [{ inspectionId: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.maintenanceRequest.findMany({
        where: { ownerId },
        orderBy: { reportedAt: 'asc' },
      }),
      this.prisma.billingInvoice.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.attachment.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const attachmentRows = await Promise.all(
      attachments.map(async (att) => {
        let signedUrl = '';
        try {
          signedUrl = await this.attachmentsService.getPresignedUrlForKey(
            att.storageKey,
            att.originalName,
            att.mimeType,
            86400,
            att.storageBucket,
          );
        } catch {
          signedUrl = '';
        }
        return [
          att.id,
          att.entityType,
          att.originalName,
          att.mimeType,
          att.sizeBytes,
          att.createdAt,
          signedUrl,
        ];
      }),
    );

    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="eirady-account-export-${dateStamp}.zip"`,
    );

    const archive = createArchive('zip', { zlib: { level: 6 } });
    archive.on('error', (err: Error) => {
      this.logger.error(`Account export ZIP stream error: ${err.message}`);
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.end();
      }
    });

    const finished = new Promise<void>((resolve, reject) => {
      res.on('close', () => resolve());
      res.on('finish', () => resolve());
      archive.on('error', reject);
    });

    archive.pipe(res);

    archive.append(
      serializeToCsv(
        ['id', 'name', 'propertyType', 'address', 'city', 'district', 'status', 'createdAt'],
        properties.map((p) => [
          p.id,
          p.name,
          p.propertyType,
          p.address,
          p.city,
          p.district,
          p.status,
          p.createdAt,
        ]),
      ),
      { name: 'properties.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'propertyId', 'unitNumber', 'unitType', 'floor', 'areaSqm', 'administrativeStatus', 'notes', 'createdAt'],
        units.map((u) => [
          u.id,
          u.propertyId,
          u.unitNumber,
          u.unitType,
          u.floor,
          u.areaSqm,
          u.administrativeStatus,
          u.notes,
          u.createdAt,
        ]),
      ),
      { name: 'units.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'fullName', 'phone', 'email', 'notes', 'createdAt'],
        tenants.map((t) => [
          t.id,
          t.fullName,
          t.phone,
          t.email,
          t.notes,
          t.createdAt,
        ]),
      ),
      { name: 'tenants.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'propertyId', 'unitId', 'tenantId', 'status', 'startDate', 'endDate', 'monthlyRent', 'securityDeposit', 'currency', 'createdAt'],
        leases.map((l) => [
          l.id,
          l.propertyId,
          l.unitId,
          l.tenantId,
          l.status,
          l.startDate,
          l.endDate,
          l.monthlyRent,
          l.securityDeposit,
          l.currency,
          l.createdAt,
        ]),
      ),
      { name: 'leases.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'leaseId', 'periodStart', 'periodEnd', 'dueDate', 'amountDue', 'currency', 'isVoided', 'voidReason', 'createdAt'],
        rentSchedules.map((rs) => [
          rs.id,
          rs.leaseId,
          rs.periodStart,
          rs.periodEnd,
          rs.dueDate,
          rs.amountDue,
          rs.currency,
          rs.isVoided,
          rs.voidReason,
          rs.createdAt,
        ]),
      ),
      { name: 'rent-schedules.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'leaseId', 'paymentDate', 'amount', 'currency', 'paymentMethod', 'referenceNumber', 'status', 'notes', 'createdAt'],
        payments.map((p) => [
          p.id,
          p.leaseId,
          p.paymentDate,
          p.amount,
          p.currency,
          p.paymentMethod,
          p.referenceNumber,
          p.status,
          p.notes,
          p.createdAt,
        ]),
      ),
      { name: 'payments.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'paymentId', 'rentScheduleId', 'amount', 'isReversed', 'createdAt'],
        paymentAllocations.map((pa) => [
          pa.id,
          pa.paymentId,
          pa.rentScheduleId,
          pa.amount,
          pa.isReversed,
          pa.createdAt,
        ]),
      ),
      { name: 'payment-allocations.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'leaseId', 'type', 'amount', 'currency', 'transactionDate', 'status', 'createdAt'],
        depositTransactions.map((dt) => [
          dt.id,
          dt.leaseId,
          dt.type,
          dt.amount,
          dt.currency,
          dt.transactionDate,
          dt.status,
          dt.createdAt,
        ]),
      ),
      { name: 'deposit-transactions.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'propertyId', 'unitId', 'category', 'amount', 'currency', 'expenseDate', 'vendor', 'description', 'status', 'createdAt'],
        expenses.map((e) => [
          e.id,
          e.propertyId,
          e.unitId,
          e.category,
          e.amount,
          e.currency,
          e.expenseDate,
          e.vendor,
          e.description,
          e.status,
          e.createdAt,
        ]),
      ),
      { name: 'expenses.csv' },
    );

    archive.append(
      serializeToCsv(
        [
          'id',
          'leaseId',
          'unitId',
          'type',
          'status',
          'inspectedAt',
          'electricityMeter',
          'waterMeter',
          'gasMeter',
          'electricityCardBalance',
          'waterCardBalance',
          'gasCardBalance',
          'electricityCardHandedOver',
          'waterCardHandedOver',
          'gasCardHandedOver',
          'keysCount',
          'generalNotes',
          'finalizedAt',
          'revisionNumber',
          'originalFinalizedAt',
          'lastReopenReason',
          'tenantSignedAt',
          'tenantSignerName',
          'tenantSignoffComment',
          'createdAt',
        ],
        unitInspections.map((ins) => [
          ins.id,
          ins.leaseId,
          ins.unitId,
          ins.type,
          ins.status,
          ins.inspectedAt,
          ins.electricityMeter,
          ins.waterMeter,
          ins.gasMeter,
          ins.electricityCardBalance,
          ins.waterCardBalance,
          ins.gasCardBalance,
          ins.electricityCardHandedOver,
          ins.waterCardHandedOver,
          ins.gasCardHandedOver,
          ins.keysCount,
          ins.generalNotes,
          ins.finalizedAt,
          ins.revisionNumber,
          ins.originalFinalizedAt,
          ins.lastReopenReason,
          ins.tenantSignedAt,
          ins.tenantSignerName,
          ins.tenantSignoffComment,
          ins.createdAt,
        ]),
      ),
      { name: 'unit-inspections.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'inspectionId', 'areaKey', 'label', 'condition', 'quantity', 'room', 'estimatedRepairCost', 'notes', 'sortOrder'],
        inspectionItems.map((item) => [
          item.id,
          item.inspectionId,
          item.areaKey,
          item.label,
          item.condition,
          item.quantity,
          item.room,
          item.estimatedRepairCost,
          item.notes,
          item.sortOrder,
        ]),
      ),
      { name: 'inspection-items.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'inspectionId', 'note', 'createdAt'],
        inspectionAddendums.map((add) => [
          add.id,
          add.inspectionId,
          add.note,
          add.createdAt,
        ]),
      ),
      { name: 'inspection-addendums.csv' },
    );

    archive.append(
      serializeToCsv(
        [
          'id',
          'propertyId',
          'unitId',
          'leaseId',
          'sourceInspectionItemId',
          'title',
          'category',
          'priority',
          'status',
          'costBearer',
          'estimatedCost',
          'actualCost',
          'vendor',
          'reportedAt',
          'resolvedAt',
          'resolutionNotes',
          'expenseId',
          'depositTransactionId',
          'createdAt',
        ],
        maintenanceRequests.map((m) => [
          m.id,
          m.propertyId,
          m.unitId,
          m.leaseId,
          m.sourceInspectionItemId,
          m.title,
          m.category,
          m.priority,
          m.status,
          m.costBearer,
          m.estimatedCost,
          m.actualCost,
          m.vendor,
          m.reportedAt,
          m.resolvedAt,
          m.resolutionNotes,
          m.expenseId,
          m.depositTransactionId,
          m.createdAt,
        ]),
      ),
      { name: 'maintenance-requests.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'number', 'plan', 'interval', 'listPrice', 'creditApplied', 'amount', 'currency', 'status', 'paidAt', 'periodStart', 'periodEnd', 'createdAt'],
        billingInvoices.map((inv) => [
          inv.id,
          inv.number,
          inv.plan,
          inv.interval,
          inv.listPrice,
          inv.creditApplied,
          inv.amount,
          inv.currency,
          inv.status,
          inv.paidAt,
          inv.periodStart,
          inv.periodEnd,
          inv.createdAt,
        ]),
      ),
      { name: 'billing-invoices.csv' },
    );

    archive.append(
      serializeToCsv(
        ['id', 'entityType', 'originalName', 'mimeType', 'sizeBytes', 'createdAt', 'signedDownloadUrl24h'],
        attachmentRows,
      ),
      { name: 'attachments.csv' },
    );

    await archive.finalize();
    await finished;
  }

  async scheduleDeletion(
    ownerId: string,
    dto: RequestAccountDeletionDto,
    meta: AccountActionMeta = {},
  ): Promise<AccountDeletionStatusDto> {
    if (!ALLOWED_CONFIRMATIONS.has(dto.confirmation.trim().toUpperCase()) && dto.confirmation.trim() !== 'حذف') {
      throw new BadRequestException(
        'Please type DELETE (or حذف) to confirm account deletion',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
      include: { subscription: true },
    });
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const validPassword = await argon2.verify(
      user.passwordHash,
      dto.currentPassword,
    );
    if (!validPassword) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const now = new Date();
    const scheduledAt = new Date(
      now.getTime() + ACCOUNT_DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000,
    );
    const currentTokenHash = meta.currentRefreshToken
      ? createHash('sha256').update(meta.currentRefreshToken).digest('hex')
      : null;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: ownerId },
        data: { deletionScheduledAt: scheduledAt },
      });

      if (
        user.subscription &&
        user.subscription.status === SubscriptionStatus.ACTIVE &&
        !user.subscription.cancelAtPeriodEnd
      ) {
        await tx.subscription.update({
          where: { id: user.subscription.id },
          data: {
            status: SubscriptionStatus.CANCELED,
            cancelAtPeriodEnd: true,
          },
        });
      }

      await tx.refreshToken.updateMany({
        where: {
          userId: ownerId,
          revokedAt: null,
          ...(currentTokenHash ? { tokenHash: { not: currentTokenHash } } : {}),
        },
        data: { revokedAt: now },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'USER',
          entityId: ownerId,
          action: AuditAction.TERMINATE,
          afterSnapshot: {
            deletionScheduledAt: scheduledAt.toISOString(),
          },
          reason: 'ACCOUNT_DELETION_SCHEDULED',
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        },
        tx,
      );
    });

    await this.mailService
      .sendAccountDeletionEmail({
        to: user.email,
        fullName: user.fullName,
        locale: this.resolveLocale(user.preferredLanguage),
        scheduledForDate: scheduledAt.toISOString().slice(0, 10),
        canceled: false,
      })
      .catch((err) => {
        this.logger.warn(
          `Account deletion email failed for ${user.email}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });

    return {
      scheduled: true,
      deletionScheduledAt: scheduledAt.toISOString(),
      graceDays: ACCOUNT_DELETION_GRACE_DAYS,
    };
  }

  async cancelDeletion(
    ownerId: string,
    meta: AccountActionMeta = {},
  ): Promise<AccountDeletionStatusDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: ownerId },
    });
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: ownerId },
        data: { deletionScheduledAt: null },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'USER',
          entityId: ownerId,
          action: AuditAction.ACTIVATE,
          reason: 'ACCOUNT_DELETION_CANCELED',
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        },
        tx,
      );
    });

    await this.mailService
      .sendAccountDeletionEmail({
        to: user.email,
        fullName: user.fullName,
        locale: this.resolveLocale(user.preferredLanguage),
        canceled: true,
      })
      .catch((err) => {
        this.logger.warn(
          `Account deletion cancel email failed for ${user.email}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });

    return {
      scheduled: false,
      deletionScheduledAt: null,
      graceDays: ACCOUNT_DELETION_GRACE_DAYS,
    };
  }

  async processScheduledDeletions(now = new Date()): Promise<{
    deletedUsersCount: number;
    anonymizedInvoicesCount: number;
  }> {
    const dueUsers = await this.prisma.user.findMany({
      where: {
        deletionScheduledAt: { lte: now },
      },
      select: { id: true },
    });

    let deletedUsersCount = 0;
    let anonymizedInvoicesCount = 0;

    for (const user of dueUsers) {
      try {
        await this.attachmentsService.deleteOwnerPrefix(user.id);

        const anonymized = await this.prisma.$transaction(async (tx) => {
          const invResult = await tx.billingInvoice.updateMany({
            where: { ownerId: user.id },
            data: {
              ownerId: null,
              subscriptionId: null,
              customerName: '[Deleted User]',
              customerEmail: null,
            },
          });

          // Explicitly remove child records with ON DELETE RESTRICT in dependency order
          await tx.maintenanceRequest.deleteMany({ where: { ownerId: user.id } });
          await tx.paymentAllocation.deleteMany({ where: { ownerId: user.id } });
          await tx.payment.deleteMany({ where: { ownerId: user.id } });
          await tx.depositTransaction.deleteMany({ where: { ownerId: user.id } });
          await tx.inspectionAddendum.deleteMany({ where: { ownerId: user.id } });
          await tx.inspectionItem.deleteMany({ where: { ownerId: user.id } });
          await tx.unitInspection.deleteMany({ where: { ownerId: user.id } });
          await tx.rentSchedule.deleteMany({ where: { ownerId: user.id } });
          await tx.rentAmendment.deleteMany({ where: { ownerId: user.id } });
          await tx.expense.deleteMany({ where: { ownerId: user.id } });
          await tx.lease.deleteMany({ where: { ownerId: user.id } });
          await tx.unit.deleteMany({ where: { ownerId: user.id } });
          await tx.property.deleteMany({ where: { ownerId: user.id } });
          await tx.tenant.deleteMany({ where: { ownerId: user.id } });
          await tx.attachment.deleteMany({ where: { ownerId: user.id } });
          await tx.auditLog.deleteMany({
            where: {
              OR: [{ ownerId: user.id }, { actorUserId: user.id }],
            },
          });

          await tx.user.delete({
            where: { id: user.id },
          });

          return invResult.count;
        });

        deletedUsersCount += 1;
        anonymizedInvoicesCount += anonymized;
      } catch (err) {
        this.logger.error(
          `Failed hard-deleting scheduled user ${user.id}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    return { deletedUsersCount, anonymizedInvoicesCount };
  }

  private resolveLocale(value: string): SupportedLocale {
    return SUPPORTED_LOCALES.includes(value as SupportedLocale)
      ? (value as SupportedLocale)
      : DEFAULT_LOCALE;
  }
}
