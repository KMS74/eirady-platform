import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';
import { parseIsoDateToUtcMidnight } from '@/common/utils/date.utils.js';
import { ZERO_DECIMAL } from '@/common/utils/decimal.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AttachmentsService } from '@/modules/attachments/attachments.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { calculateDepositSummary } from './domain/deposit-calculator.js';
import type {
  CreateDepositTransactionDto,
  ReverseDepositTransactionDto,
} from './dto/lease-actions.dto.js';

/**
 * Focused service owning the Lease security deposit ledger with row-level
 * FOR UPDATE locking on the parent Lease row (M1, C2).
 */
@Injectable()
export class LeaseDepositsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private async lockLeaseRowOrThrow(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
  ): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "leases"
      WHERE id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
      FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new NotFoundException('Lease not found');
    }
  }

  async recordDeductionInTransaction(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
    params: {
      amount: number;
      transactionDate: string;
      reason: string;
      sourceInspectionId?: string | null;
    },
  ): Promise<{ id: string }> {
    await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

    const lease = await tx.lease.findFirst({
      where: { id: leaseId, ownerId },
      include: { depositTransactions: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    const currentSummary = calculateDepositSummary(
      lease.securityDeposit,
      lease.depositTransactions,
    );
    const amountDecimal = new Decimal(params.amount);
    const held = new Decimal(currentSummary.heldBalance);
    if (amountDecimal.gt(held)) {
      throw new ConflictException(
        `Deposit deduction (${amountDecimal.toFixed(2)}) cannot exceed currently held deposit balance (${held.toFixed(2)})`,
      );
    }

    const txDate = parseIsoDateToUtcMidnight(params.transactionDate);
    const created = await tx.depositTransaction.create({
      data: {
        ownerId,
        leaseId: lease.id,
        tenantId: lease.tenantId,
        type: 'DEDUCTION',
        amount: new Prisma.Decimal(params.amount),
        currency: lease.currency,
        transactionDate: txDate,
        paymentMethod: null,
        referenceNumber: null,
        reason: params.reason.trim() || null,
        attachmentId: null,
        sourceInspectionId: params.sourceInspectionId ?? null,
        status: 'POSTED',
      },
      select: {
        id: true,
        type: true,
        amount: true,
        reason: true,
        sourceInspectionId: true,
      },
    });

    await this.auditLogs.record(
      {
        ownerId,
        actorUserId: ownerId,
        entityType: 'DEPOSIT_TRANSACTION',
        entityId: created.id,
        action: AuditAction.CREATE,
        afterSnapshot: {
          leaseId: lease.id,
          type: created.type,
          amount: created.amount.toFixed(2),
          transactionDate: params.transactionDate,
          ...(created.sourceInspectionId
            ? { sourceInspectionId: created.sourceInspectionId }
            : {}),
        },
        reason: created.reason,
      },
      tx,
    );

    return { id: created.id };
  }

  async recordTransaction(
    ownerId: string,
    leaseId: string,
    dto: CreateDepositTransactionDto,
  ): Promise<void> {
    if (dto.attachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.attachmentId,
      );
    }

    if (dto.sourceInspectionId && dto.type !== 'DEDUCTION') {
      throw new BadRequestException(
        'sourceInspectionId can only be linked to a security deposit DEDUCTION',
      );
    }

    const txDate = parseIsoDateToUtcMidnight(dto.transactionDate);

    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: { depositTransactions: true },
      });
      if (!lease) {
        throw new NotFoundException('Lease not found');
      }

      if (dto.sourceInspectionId) {
        const inspection = await tx.unitInspection.findFirst({
          where: {
            id: dto.sourceInspectionId,
            ownerId,
            leaseId: lease.id,
          },
          select: { id: true, type: true, status: true },
        });
        if (!inspection) {
          throw new NotFoundException(
            'Source inspection not found for this lease',
          );
        }
        if (
          inspection.type !== 'MOVE_OUT' ||
          inspection.status !== 'FINALIZED'
        ) {
          throw new ConflictException(
            'Security deposit deductions can only be linked to a FINALIZED MOVE_OUT inspection',
          );
        }
      }

      const currentSummary = calculateDepositSummary(
        lease.securityDeposit,
        lease.depositTransactions,
      );
      const amountDecimal = new Decimal(dto.amount);

      if (dto.type === 'DEDUCTION' || dto.type === 'REFUND') {
        const held = new Decimal(currentSummary.heldBalance);
        if (amountDecimal.gt(held)) {
          throw new ConflictException(
            `Deposit ${dto.type.toLowerCase()} (${amountDecimal.toFixed(2)}) cannot exceed currently held deposit balance (${held.toFixed(2)})`,
          );
        }
      }

      const created = await tx.depositTransaction.create({
        data: {
          ownerId,
          leaseId: lease.id,
          tenantId: lease.tenantId,
          type: dto.type,
          amount: new Prisma.Decimal(dto.amount),
          currency: lease.currency,
          transactionDate: txDate,
          paymentMethod: dto.paymentMethod ?? null,
          referenceNumber:
            dto.referenceNumber && dto.referenceNumber.trim().length > 0
              ? dto.referenceNumber.trim()
              : null,
          reason:
            dto.reason && dto.reason.trim().length > 0
              ? dto.reason.trim()
              : null,
          attachmentId: dto.attachmentId ?? null,
          sourceInspectionId: dto.sourceInspectionId ?? null,
          status: 'POSTED',
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'DEPOSIT_TRANSACTION',
          entityId: created.id,
          action: AuditAction.CREATE,
          afterSnapshot: {
            leaseId: lease.id,
            type: created.type,
            amount: created.amount.toFixed(2),
            transactionDate: dto.transactionDate,
            ...(created.sourceInspectionId
              ? { sourceInspectionId: created.sourceInspectionId }
              : {}),
          },
          reason: created.reason,
        },
        tx,
      );
    });
  }

  async reverseTransaction(
    ownerId: string,
    leaseId: string,
    depositId: string,
    dto: ReverseDepositTransactionDto,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockLeaseRowOrThrow(tx, ownerId, leaseId);

      const lease = await tx.lease.findFirst({
        where: { id: leaseId, ownerId },
        include: { depositTransactions: true },
      });
      if (!lease) {
        throw new NotFoundException('Lease not found');
      }

      const target = lease.depositTransactions.find((d) => d.id === depositId);
      if (!target) {
        throw new NotFoundException('Deposit transaction not found');
      }
      if (target.status === 'REVERSED') {
        throw new ConflictException('Deposit transaction is already reversed');
      }

      if (target.type === 'COLLECTION') {
        const remainingEntries = lease.depositTransactions.filter(
          (d) => d.id !== depositId && d.status === 'POSTED',
        );
        let remainingCollected = ZERO_DECIMAL;
        let remainingOutflows = ZERO_DECIMAL;
        for (const item of remainingEntries) {
          if (item.type === 'COLLECTION') {
            remainingCollected = remainingCollected.plus(
              item.amount.toFixed(2),
            );
          } else {
            remainingOutflows = remainingOutflows.plus(item.amount.toFixed(2));
          }
        }
        if (remainingCollected.lt(remainingOutflows)) {
          throw new ConflictException(
            'Cannot reverse deposit collection while deductions or refunds depend on it',
          );
        }
      }

      await tx.depositTransaction.update({
        where: { id: depositId },
        data: {
          status: 'REVERSED',
          reversedAt: new Date(),
          reversedByUserId: ownerId,
          reversalReason: dto.reason.trim(),
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'DEPOSIT_TRANSACTION',
          entityId: depositId,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            status: 'POSTED',
            type: target.type,
            amount: target.amount.toFixed(2),
          },
          afterSnapshot: {
            status: 'REVERSED',
            reversalReason: dto.reason.trim(),
          },
          reason: dto.reason.trim(),
        },
        tx,
      );
    });
  }
}
