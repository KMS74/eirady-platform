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
import { PassThrough } from 'node:stream';
import type { Response } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MailService } from '../mail/mail.service';
import { formatCsvRow } from './csv-serializer';
import type { RequestAccountDeletionDto } from './dto/request-deletion.dto';

export const ACCOUNT_DELETION_GRACE_DAYS = 14;
const EXPORT_CURSOR_BATCH_SIZE = 500;
const EXPORT_SIGN_CONCURRENCY = 10;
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

  private async appendCursorStreamedCsv<TRow extends { id: string }>(
    archive: Archiver,
    filename: string,
    headers: readonly string[],
    fetchBatch: (cursorId?: string) => Promise<TRow[]>,
    mapBatchToRows: (
      batch: TRow[],
    ) => Promise<ReadonlyArray<ReadonlyArray<unknown>>> | ReadonlyArray<ReadonlyArray<unknown>>,
  ): Promise<void> {
    const stream = new PassThrough();
    archive.append(stream, { name: filename });

    try {
      // UTF-8 BOM so Microsoft Excel renders Arabic text cleanly
      stream.write(`\uFEFF${formatCsvRow(headers)}`);

      let cursorId: string | undefined;
      while (true) {
        const batch = await fetchBatch(cursorId);
        if (batch.length === 0) {
          break;
        }

        const rows = await mapBatchToRows(batch);
        for (const row of rows) {
          if (!stream.write(formatCsvRow(row))) {
            await new Promise<void>((resolve) => stream.once('drain', resolve));
          }
        }

        if (batch.length < EXPORT_CURSOR_BATCH_SIZE) {
          break;
        }
        cursorId = batch[batch.length - 1]?.id;
      }

      stream.end();
    } catch (err) {
      stream.destroy(err instanceof Error ? err : new Error(String(err)));
      throw err;
    }
  }

  async streamFullExportZip(ownerId: string, res: Response): Promise<void> {
    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="eirady-account-export-${dateStamp}.zip"`,
    );

    const archive = createArchive('zip', { zlib: { level: 6 } });
    const finished = new Promise<void>((resolve, reject) => {
      res.on('close', () => resolve());
      res.on('finish', () => resolve());
      archive.on('error', (err: Error) => {
        this.logger.error(`Account export ZIP stream error: ${err.message}`);
        if (!res.headersSent) {
          res.status(500).end();
        } else {
          res.end();
        }
        reject(err);
      });
    });

    archive.pipe(res);

    // Stream each table sequentially in cursor-paginated batches (1 DB connection, flat heap) (H1)
    await this.appendCursorStreamedCsv(
      archive,
      'properties.csv',
      ['id', 'name', 'propertyType', 'address', 'city', 'district', 'status', 'createdAt'],
      (cursorId) =>
        this.prisma.property.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((p) => [
          p.id,
          p.name,
          p.propertyType,
          p.address,
          p.city,
          p.district,
          p.status,
          p.createdAt,
        ]),
    );

    await this.appendCursorStreamedCsv(
      archive,
      'units.csv',
      ['id', 'propertyId', 'unitNumber', 'unitType', 'floor', 'areaSqm', 'administrativeStatus', 'notes', 'createdAt'],
      (cursorId) =>
        this.prisma.unit.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((u) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'tenants.csv',
      ['id', 'fullName', 'phone', 'email', 'notes', 'createdAt'],
      (cursorId) =>
        this.prisma.tenant.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((t) => [
          t.id,
          t.fullName,
          t.phone,
          t.email,
          t.notes,
          t.createdAt,
        ]),
    );

    await this.appendCursorStreamedCsv(
      archive,
      'leases.csv',
      ['id', 'propertyId', 'unitId', 'tenantId', 'status', 'startDate', 'endDate', 'monthlyRent', 'securityDeposit', 'currency', 'createdAt'],
      (cursorId) =>
        this.prisma.lease.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((l) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'rent-schedules.csv',
      ['id', 'leaseId', 'periodStart', 'periodEnd', 'dueDate', 'amountDue', 'currency', 'isVoided', 'voidReason', 'createdAt'],
      (cursorId) =>
        this.prisma.rentSchedule.findMany({
          where: { ownerId },
          orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((rs) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'payments.csv',
      ['id', 'leaseId', 'paymentDate', 'amount', 'currency', 'paymentMethod', 'referenceNumber', 'status', 'notes', 'createdAt'],
      (cursorId) =>
        this.prisma.payment.findMany({
          where: { ownerId },
          orderBy: [{ paymentDate: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((p) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'payment-allocations.csv',
      ['id', 'paymentId', 'rentScheduleId', 'amount', 'isReversed', 'createdAt'],
      (cursorId) =>
        this.prisma.paymentAllocation.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((pa) => [
          pa.id,
          pa.paymentId,
          pa.rentScheduleId,
          pa.amount,
          pa.isReversed,
          pa.createdAt,
        ]),
    );

    await this.appendCursorStreamedCsv(
      archive,
      'deposit-transactions.csv',
      ['id', 'leaseId', 'type', 'amount', 'currency', 'transactionDate', 'status', 'createdAt'],
      (cursorId) =>
        this.prisma.depositTransaction.findMany({
          where: { ownerId },
          orderBy: [{ transactionDate: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((dt) => [
          dt.id,
          dt.leaseId,
          dt.type,
          dt.amount,
          dt.currency,
          dt.transactionDate,
          dt.status,
          dt.createdAt,
        ]),
    );

    await this.appendCursorStreamedCsv(
      archive,
      'expenses.csv',
      ['id', 'propertyId', 'unitId', 'category', 'amount', 'currency', 'expenseDate', 'vendor', 'description', 'status', 'createdAt'],
      (cursorId) =>
        this.prisma.expense.findMany({
          where: { ownerId },
          orderBy: [{ expenseDate: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((e) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'unit-inspections.csv',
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
      (cursorId) =>
        this.prisma.unitInspection.findMany({
          where: { ownerId },
          orderBy: [{ inspectedAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((ins) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'inspection-items.csv',
      ['id', 'inspectionId', 'areaKey', 'label', 'condition', 'quantity', 'room', 'estimatedRepairCost', 'notes', 'sortOrder'],
      (cursorId) =>
        this.prisma.inspectionItem.findMany({
          where: { ownerId },
          orderBy: [{ inspectionId: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((item) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'inspection-addendums.csv',
      ['id', 'inspectionId', 'note', 'createdAt'],
      (cursorId) =>
        this.prisma.inspectionAddendum.findMany({
          where: { ownerId },
          orderBy: [{ inspectionId: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((add) => [
          add.id,
          add.inspectionId,
          add.note,
          add.createdAt,
        ]),
    );

    await this.appendCursorStreamedCsv(
      archive,
      'maintenance-requests.csv',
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
      (cursorId) =>
        this.prisma.maintenanceRequest.findMany({
          where: { ownerId },
          orderBy: [{ reportedAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((m) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'billing-invoices.csv',
      ['id', 'number', 'plan', 'interval', 'listPrice', 'creditApplied', 'amount', 'currency', 'status', 'paidAt', 'periodStart', 'periodEnd', 'createdAt'],
      (cursorId) =>
        this.prisma.billingInvoice.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      (batch) =>
        batch.map((inv) => [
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
    );

    await this.appendCursorStreamedCsv(
      archive,
      'attachments.csv',
      ['id', 'entityType', 'originalName', 'mimeType', 'sizeBytes', 'createdAt', 'signedDownloadUrl24h'],
      (cursorId) =>
        this.prisma.attachment.findMany({
          where: { ownerId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: EXPORT_CURSOR_BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        }),
      async (batch) => {
        const rows: ReadonlyArray<unknown>[] = [];
        for (let i = 0; i < batch.length; i += EXPORT_SIGN_CONCURRENCY) {
          const chunk = batch.slice(i, i + EXPORT_SIGN_CONCURRENCY);
          const signedChunk = await Promise.all(
            chunk.map(async (att) => {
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
          rows.push(...signedChunk);
        }
        return rows;
      },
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
