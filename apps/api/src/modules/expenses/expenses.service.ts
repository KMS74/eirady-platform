import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  type ExpenseCategory,
  type ExpenseDetailDto,
  type ExpenseDto,
  type ExpensesListSummaryDto,
  type PaginatedResponseWithSummary,
  type PaymentMethod,
  type SupportedCurrency,
  type TransactionStatus,
} from '@pms/shared';
import { AuditAction, Prisma } from '@prisma/client';
import {
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../common/utils/date.utils';
import { toMoneyString } from '../../common/utils/decimal.utils';
import { PrismaService } from '../../database/prisma.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import type {
  CreateExpenseDto,
  ListExpensesQueryDto,
  ReverseExpenseDto,
} from './dto/expense.dto';

interface ExpenseRecordForMapping {
  id: string;
  propertyId: string;
  unitId: string | null;
  amount: Prisma.Decimal;
  currency: string;
  category: string;
  description: string;
  expenseDate: Date;
  paymentMethod: string;
  vendor: string | null;
  attachmentId: string | null;
  status: string;
  reversedAt: Date | null;
  reversalReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: { name: string };
  unit: { unitNumber: string } | null;
}

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private mapExpenseToDto(expense: ExpenseRecordForMapping): ExpenseDto {
    return {
      id: expense.id,
      propertyId: expense.propertyId,
      propertyName: expense.property.name,
      unitId: expense.unitId,
      unitNumber: expense.unit?.unitNumber ?? null,
      amount: toMoneyString(expense.amount),
      currency: (expense.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      category: expense.category as ExpenseCategory,
      description: expense.description,
      expenseDate: toIsoDateString(expense.expenseDate),
      paymentMethod: expense.paymentMethod as PaymentMethod,
      vendor: expense.vendor,
      attachmentId: expense.attachmentId,
      status: expense.status as TransactionStatus,
      reversedAt: expense.reversedAt ? expense.reversedAt.toISOString() : null,
      reversalReason: expense.reversalReason,
      createdAt: expense.createdAt.toISOString(),
      updatedAt: expense.updatedAt.toISOString(),
    };
  }

  async createInTransaction(
    tx: Prisma.TransactionClient,
    ownerId: string,
    dto: CreateExpenseDto,
  ): Promise<{ id: string }> {
    const trimmedKey = dto.idempotencyKey?.trim() || null;

    const property = await tx.property.findFirst({
      where: { id: dto.propertyId, ownerId },
      select: { id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (dto.unitId) {
      const unit = await tx.unit.findFirst({
        where: {
          id: dto.unitId,
          propertyId: dto.propertyId,
          ownerId,
        },
        select: { id: true },
      });
      if (!unit) {
        throw new NotFoundException('Unit not found under the selected property');
      }
    }

    if (dto.attachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.attachmentId,
        tx,
      );
    }

    const expenseDate = parseIsoDateToUtcMidnight(dto.expenseDate);
    const created = await tx.expense.create({
      data: {
        ownerId,
        propertyId: dto.propertyId,
        unitId: dto.unitId ?? null,
        amount: new Prisma.Decimal(dto.amount),
        currency: DEFAULT_CURRENCY,
        category: dto.category,
        description: dto.description.trim(),
        expenseDate,
        paymentMethod: dto.paymentMethod,
        vendor:
          dto.vendor && dto.vendor.trim().length > 0
            ? dto.vendor.trim()
            : null,
        attachmentId: dto.attachmentId ?? null,
        status: 'POSTED',
        idempotencyKey: trimmedKey,
      },
      select: {
        id: true,
        propertyId: true,
        unitId: true,
        amount: true,
        category: true,
        paymentMethod: true,
        vendor: true,
      },
    });

    await this.auditLogs.record(
      {
        ownerId,
        actorUserId: ownerId,
        entityType: 'EXPENSE',
        entityId: created.id,
        action: AuditAction.CREATE,
        afterSnapshot: {
          propertyId: created.propertyId,
          unitId: created.unitId,
          amount: created.amount.toFixed(2),
          category: created.category,
          expenseDate: dto.expenseDate,
          paymentMethod: created.paymentMethod,
          vendor: created.vendor,
        },
      },
      tx,
    );

    return { id: created.id };
  }

  async create(ownerId: string, dto: CreateExpenseDto): Promise<ExpenseDetailDto> {
    const trimmedKey = dto.idempotencyKey?.trim() || null;

    if (trimmedKey) {
      const existing = await this.prisma.expense.findUnique({
        where: {
          ownerId_idempotencyKey: {
            ownerId,
            idempotencyKey: trimmedKey,
          },
        },
        select: { id: true },
      });
      if (existing) {
        return this.findOne(ownerId, existing.id);
      }
    }

    const property = await this.prisma.property.findFirst({
      where: { id: dto.propertyId, ownerId },
      select: { id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (dto.unitId) {
      const unit = await this.prisma.unit.findFirst({
        where: {
          id: dto.unitId,
          propertyId: dto.propertyId,
          ownerId,
        },
        select: { id: true },
      });
      if (!unit) {
        throw new NotFoundException('Unit not found under the selected property');
      }
    }

    if (dto.attachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.attachmentId,
      );
    }

    const expenseDate = parseIsoDateToUtcMidnight(dto.expenseDate);

    try {
      const createdId = await this.prisma.$transaction(async (tx) => {
        const created = await tx.expense.create({
          data: {
            ownerId,
            propertyId: dto.propertyId,
            unitId: dto.unitId ?? null,
            amount: new Prisma.Decimal(dto.amount),
            currency: DEFAULT_CURRENCY,
            category: dto.category,
            description: dto.description.trim(),
            expenseDate,
            paymentMethod: dto.paymentMethod,
            vendor:
              dto.vendor && dto.vendor.trim().length > 0
                ? dto.vendor.trim()
                : null,
            attachmentId: dto.attachmentId ?? null,
            status: 'POSTED',
            idempotencyKey: trimmedKey,
          },
        });

        await this.auditLogs.record(
          {
            ownerId,
            actorUserId: ownerId,
            entityType: 'EXPENSE',
            entityId: created.id,
            action: AuditAction.CREATE,
            afterSnapshot: {
              propertyId: created.propertyId,
              unitId: created.unitId,
              amount: created.amount.toFixed(2),
              category: created.category,
              expenseDate: dto.expenseDate,
              paymentMethod: created.paymentMethod,
              vendor: created.vendor,
            },
          },
          tx,
        );

        return created.id;
      });

      return this.findOne(ownerId, createdId);
    } catch (error) {
      if (
        trimmedKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.expense.findUnique({
          where: {
            ownerId_idempotencyKey: {
              ownerId,
              idempotencyKey: trimmedKey,
            },
          },
          select: { id: true },
        });
        if (existing) {
          return this.findOne(ownerId, existing.id);
        }
      }
      throw error;
    }
  }

  async findAll(
    ownerId: string,
    query: ListExpensesQueryDto,
  ): Promise<PaginatedResponseWithSummary<ExpenseDto, ExpensesListSummaryDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.fromDate) {
      dateFilter.gte = parseIsoDateToUtcMidnight(query.fromDate);
    }
    if (query.toDate) {
      dateFilter.lte = parseIsoDateToUtcMidnight(query.toDate);
    }

    const where: Prisma.ExpenseWhereInput = {
      ownerId,
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.fromDate || query.toDate ? { expenseDate: dateFilter } : {}),
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              {
                description: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                vendor: {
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

    const [total, records, postedSummary] = await Promise.all([
      this.prisma.expense.count({ where }),
      this.prisma.expense.findMany({
        where,
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.expense.aggregate({
        where: { AND: [where, { status: 'POSTED' }] },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    return {
      data: records.map((r) => this.mapExpenseToDto(r)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        totalAmount: toMoneyString(postedSummary._sum.amount),
        postedCount: postedSummary._count._all,
      },
    };
  }

  async findOne(ownerId: string, expenseId: string): Promise<ExpenseDetailDto> {
    const expense = await this.prisma.expense.findFirst({
      where: { id: expenseId, ownerId },
      include: {
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
        attachment: true,
      },
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    const baseDto = this.mapExpenseToDto(expense);
    let attachmentDto = null;
    if (expense.attachment) {
      const signed = await this.attachmentsService.getDownloadUrl(
        ownerId,
        expense.attachment.id,
      );
      attachmentDto = this.attachmentsService.toDto(
        expense.attachment,
        signed.downloadUrl,
      );
    }

    return {
      ...baseDto,
      attachment: attachmentDto,
    };
  }

  async reverse(
    ownerId: string,
    expenseId: string,
    dto: ReverseExpenseDto,
  ): Promise<ExpenseDetailDto> {
    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Expense not found');
    }
    if (existing.status === 'REVERSED') {
      throw new ConflictException('Expense is already reversed');
    }

    const trimmedReason = dto.reason.trim();

    await this.prisma.$transaction(async (tx) => {
      await tx.expense.update({
        where: { id: expenseId },
        data: {
          status: 'REVERSED',
          reversedAt: new Date(),
          reversedByUserId: ownerId,
          reversalReason: trimmedReason,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'EXPENSE',
          entityId: expenseId,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            status: 'POSTED',
            amount: existing.amount.toFixed(2),
            category: existing.category,
          },
          afterSnapshot: {
            status: 'REVERSED',
            reversalReason: trimmedReason,
          },
          reason: trimmedReason,
        },
        tx,
      );
    });

    return this.findOne(ownerId, expenseId);
  }
}
