import { Injectable } from '@nestjs/common';
import type { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';

export interface RecordAuditLogInput {
  ownerId: string;
  actorUserId?: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  beforeSnapshot?: Prisma.InputJsonValue | null;
  afterSnapshot?: Prisma.InputJsonValue | null;
  reason?: string | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    input: RecordAuditLogInput,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        ownerId: input.ownerId,
        actorUserId: input.actorUserId ?? null,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        ...(input.beforeSnapshot !== undefined && input.beforeSnapshot !== null
          ? { beforeSnapshot: input.beforeSnapshot }
          : {}),
        ...(input.afterSnapshot !== undefined && input.afterSnapshot !== null
          ? { afterSnapshot: input.afterSnapshot }
          : {}),
        reason: input.reason ?? null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  }
}
