import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import {
  DEFAULT_CURRENCY,
  type PaginatedResponseWithSummary,
  type PaymentAllocationItemDto,
  type PaymentDetailDto,
  type PaymentDto,
  type PaymentMethod,
  type PaymentsListSummaryDto,
  type PublicPaymentReceiptAllocationDto,
  type PublicPaymentReceiptDto,
  type SupportedCurrency,
  type TransactionStatus,
} from '@eirady/shared';
import { AuditAction, Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';
import {
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '@/common/utils/date.utils.js';
import { toMoneyString, ZERO_DECIMAL } from '@/common/utils/decimal.utils.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AttachmentsService } from '@/modules/attachments/attachments.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import {
  computeFifoAllocationPlan,
  computeManualAllocationPlan,
  type AllocatableScheduleState,
} from './domain/payment-allocation-engine.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';
import type {
  AllocatePaymentCreditDto,
  ListPaymentsQueryDto,
  ReversePaymentDto,
} from './dto/payment-actions.dto.js';
import type { CreateReceiptShareLinkDto } from './dto/receipt-share.dto.js';

const DEFAULT_RECEIPT_SHARE_EXPIRY_DAYS = 90;

interface PaymentRecordForMapping {
  id: string;
  leaseId: string;
  tenantId: string;
  amount: Prisma.Decimal;
  currency: string;
  paymentDate: Date;
  paymentMethod: string;
  referenceNumber: string | null;
  notes: string | null;
  receiptAttachmentId: string | null;
  receiptShareToken: string | null;
  receiptShareTokenExpiresAt: Date | null;
  receiptSharedAt: Date | null;
  status: string;
  reversedAt: Date | null;
  reversalReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  tenant: { fullName: string; phone: string };
  lease: {
    propertyId: string;
    unitId: string;
    property: { name: string; address: string; city: string };
    unit: { unitNumber: string };
  };
  allocations: Array<{
    id: string;
    paymentId: string;
    rentScheduleId: string;
    amount: Prisma.Decimal;
    isReversed: boolean;
    reversedAt: Date | null;
    createdAt: Date;
    rentSchedule: {
      periodStart: Date;
      periodEnd: Date;
      dueDate: Date;
      amountDue: Prisma.Decimal;
    };
  }>;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  private mapPaymentToDto(payment: PaymentRecordForMapping): PaymentDto {
    const amountDec = new Decimal(payment.amount.toFixed(2));
    let validAllocated = ZERO_DECIMAL;
    let activeCount = 0;

    if (payment.status === 'POSTED') {
      for (const alloc of payment.allocations) {
        if (!alloc.isReversed) {
          validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
          activeCount += 1;
        }
      }
    }

    const unallocated =
      payment.status === 'POSTED'
        ? Decimal.max(ZERO_DECIMAL, amountDec.minus(validAllocated))
        : ZERO_DECIMAL;

    return {
      id: payment.id,
      leaseId: payment.leaseId,
      tenantId: payment.tenantId,
      tenantName: payment.tenant.fullName,
      tenantPhone: payment.tenant.phone,
      propertyId: payment.lease.propertyId,
      propertyName: payment.lease.property.name,
      unitId: payment.lease.unitId,
      unitNumber: payment.lease.unit.unitNumber,
      amount: toMoneyString(payment.amount),
      allocatedAmount: validAllocated.toFixed(2),
      unallocatedAmount: unallocated.toFixed(2),
      currency: (payment.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      paymentDate: toIsoDateString(payment.paymentDate),
      paymentMethod: payment.paymentMethod as PaymentMethod,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
      receiptAttachmentId: payment.receiptAttachmentId,
      receiptSharedAt: payment.receiptSharedAt
        ? payment.receiptSharedAt.toISOString()
        : null,
      hasActiveReceiptShareLink: Boolean(
        payment.receiptShareToken &&
          (!payment.receiptShareTokenExpiresAt ||
            payment.receiptShareTokenExpiresAt.getTime() > Date.now()),
      ),
      status: payment.status as TransactionStatus,
      reversedAt: payment.reversedAt ? payment.reversedAt.toISOString() : null,
      reversalReason: payment.reversalReason,
      allocationsCount: activeCount,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
    };
  }

  async create(ownerId: string, dto: CreatePaymentDto): Promise<PaymentDetailDto> {
    const trimmedKey = dto.idempotencyKey?.trim() || null;

    if (trimmedKey) {
      const existingByKey = await this.prisma.payment.findUnique({
        where: {
          ownerId_idempotencyKey: {
            ownerId,
            idempotencyKey: trimmedKey,
          },
        },
        select: { id: true },
      });
      if (existingByKey) {
        return this.findOne(ownerId, existingByKey.id);
      }
    }

    if (dto.receiptAttachmentId) {
      await this.attachmentsService.assertOwnedAttachment(
        ownerId,
        dto.receiptAttachmentId,
      );
    }

    const paymentDate = parseIsoDateToUtcMidnight(dto.paymentDate);
    const strategy = dto.allocationStrategy ?? 'FIFO';

    try {
      const createdPaymentId = await this.prisma.$transaction(async (tx) => {
        // Lock the Lease row to serialize concurrent allocations on the same lease
        const lockedLeases = await tx.$queryRaw<
          Array<{ id: string; tenant_id: string; currency: string }>
        >`
          SELECT id, tenant_id, currency
          FROM "leases"
          WHERE id = ${dto.leaseId}::uuid AND owner_id = ${ownerId}::uuid
          FOR UPDATE
        `;

        const lockedLease = lockedLeases[0];
        if (!lockedLease) {
          throw new NotFoundException('Lease not found');
        }

        const scheduleStates = await this.lockAndLoadLeaseScheduleStates(
          tx,
          ownerId,
          dto.leaseId,
        );

        const plan =
          strategy === 'MANUAL'
            ? computeManualAllocationPlan(
                dto.amount,
                scheduleStates,
                dto.manualAllocations ?? [],
              )
            : computeFifoAllocationPlan(dto.amount, scheduleStates);

        const payment = await tx.payment.create({
          data: {
            ownerId,
            leaseId: dto.leaseId,
            tenantId: lockedLease.tenant_id,
            amount: new Prisma.Decimal(dto.amount),
            currency: lockedLease.currency || DEFAULT_CURRENCY,
            paymentDate,
            paymentMethod: dto.paymentMethod,
            referenceNumber:
              dto.referenceNumber && dto.referenceNumber.trim().length > 0
                ? dto.referenceNumber.trim()
                : null,
            notes:
              dto.notes && dto.notes.trim().length > 0
                ? dto.notes.trim()
                : null,
            receiptAttachmentId: dto.receiptAttachmentId ?? null,
            status: 'POSTED',
            idempotencyKey: trimmedKey,
          },
        });

        if (plan.allocations.length > 0) {
          await tx.paymentAllocation.createMany({
            data: plan.allocations.map((alloc) => ({
              ownerId,
              paymentId: payment.id,
              rentScheduleId: alloc.rentScheduleId,
              amount: new Prisma.Decimal(alloc.amount.toFixed(2)),
              isReversed: false,
            })),
          });
        }

        await this.auditLogs.record(
          {
            ownerId,
            actorUserId: ownerId,
            entityType: 'PAYMENT',
            entityId: payment.id,
            action: AuditAction.CREATE,
            afterSnapshot: {
              leaseId: payment.leaseId,
              amount: payment.amount.toFixed(2),
              paymentDate: dto.paymentDate,
              paymentMethod: payment.paymentMethod,
              allocationStrategy: strategy,
              allocatedTotal: plan.totalAllocated.toFixed(2),
              unallocatedCredit: plan.unallocatedRemainder.toFixed(2),
              allocations: plan.allocations.map((a) => ({
                rentScheduleId: a.rentScheduleId,
                amount: a.amount.toFixed(2),
              })),
            },
          },
          tx,
        );

        return payment.id;
      });

      return this.findOne(ownerId, createdPaymentId);
    } catch (error) {
      // Idempotency race recovery if two identical retries hit unique constraint simultaneously
      if (
        trimmedKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.payment.findUnique({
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

  async allocateCredit(
    ownerId: string,
    paymentId: string,
    dto: AllocatePaymentCreditDto,
  ): Promise<PaymentDetailDto> {
    const strategy = dto.allocationStrategy ?? 'FIFO';

    await this.prisma.$transaction(async (tx) => {
      const paymentRow = await tx.payment.findFirst({
        where: { id: paymentId, ownerId },
        select: { id: true, leaseId: true },
      });
      if (!paymentRow) {
        throw new NotFoundException('Payment not found');
      }

      // Lock parent lease first, then payment row, then schedules (consistent lock ordering)
      await tx.$queryRaw`
        SELECT id FROM "leases"
        WHERE id = ${paymentRow.leaseId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;

      const lockedPayments = await tx.$queryRaw<
        Array<{ id: string; amount: Prisma.Decimal; status: string }>
      >`
        SELECT id, amount, status
        FROM "payments"
        WHERE id = ${paymentId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;

      const lockedPayment = lockedPayments[0];
      if (!lockedPayment) {
        throw new NotFoundException('Payment not found');
      }
      if (lockedPayment.status !== 'POSTED') {
        throw new ConflictException(
          'Cannot allocate credit from a reversed payment',
        );
      }

      const existingAllocAgg = await tx.paymentAllocation.aggregate({
        where: { ownerId, paymentId, isReversed: false },
        _sum: { amount: true },
      });

      const paymentTotal = new Decimal(lockedPayment.amount.toFixed(2));
      const alreadyAllocated = new Decimal(
        (existingAllocAgg._sum.amount ?? ZERO_DECIMAL).toFixed(2),
      );
      const availableCredit = paymentTotal.minus(alreadyAllocated);

      if (availableCredit.lte(ZERO_DECIMAL)) {
        throw new ConflictException(
          'This payment has no remaining unallocated credit',
        );
      }

      const scheduleStates = await this.lockAndLoadLeaseScheduleStates(
        tx,
        ownerId,
        paymentRow.leaseId,
      );

      if (
        strategy === 'MANUAL' &&
        (!dto.manualAllocations || dto.manualAllocations.length === 0)
      ) {
        throw new BadRequestException(
          'At least one schedule allocation is required for MANUAL strategy',
        );
      }

      const plan =
        strategy === 'MANUAL'
          ? computeManualAllocationPlan(
              availableCredit,
              scheduleStates,
              dto.manualAllocations ?? [],
            )
          : computeFifoAllocationPlan(availableCredit, scheduleStates);

      if (plan.allocations.length === 0) {
        throw new ConflictException(
          'No unpaid rent schedules are available on this lease to receive credit',
        );
      }

      await tx.paymentAllocation.createMany({
        data: plan.allocations.map((alloc) => ({
          ownerId,
          paymentId,
          rentScheduleId: alloc.rentScheduleId,
          amount: new Prisma.Decimal(alloc.amount.toFixed(2)),
          isReversed: false,
        })),
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'PAYMENT',
          entityId: paymentId,
          action: AuditAction.ALLOCATE_PAYMENT,
          beforeSnapshot: {
            allocatedTotal: alreadyAllocated.toFixed(2),
            unallocatedCredit: availableCredit.toFixed(2),
          },
          afterSnapshot: {
            allocatedTotal: alreadyAllocated.plus(plan.totalAllocated).toFixed(2),
            unallocatedCredit: plan.unallocatedRemainder.toFixed(2),
            addedAllocations: plan.allocations.map((a) => ({
              rentScheduleId: a.rentScheduleId,
              amount: a.amount.toFixed(2),
            })),
          },
        },
        tx,
      );
    });

    return this.findOne(ownerId, paymentId);
  }

  async reverse(
    ownerId: string,
    paymentId: string,
    dto: ReversePaymentDto,
  ): Promise<PaymentDetailDto> {
    await this.prisma.$transaction(async (tx) => {
      const paymentRow = await tx.payment.findFirst({
        where: { id: paymentId, ownerId },
        select: { id: true, leaseId: true },
      });
      if (!paymentRow) {
        throw new NotFoundException('Payment not found');
      }

      await tx.$queryRaw`
        SELECT id FROM "leases"
        WHERE id = ${paymentRow.leaseId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;

      const lockedPayments = await tx.$queryRaw<
        Array<{ id: string; status: string; amount: Prisma.Decimal }>
      >`
        SELECT id, status, amount
        FROM "payments"
        WHERE id = ${paymentId}::uuid AND owner_id = ${ownerId}::uuid
        FOR UPDATE
      `;

      const lockedPayment = lockedPayments[0];
      if (!lockedPayment) {
        throw new NotFoundException('Payment not found');
      }
      if (lockedPayment.status === 'REVERSED') {
        throw new ConflictException('Payment is already reversed');
      }

      const now = new Date();
      const trimmedReason = dto.reason.trim();

      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'REVERSED',
          reversedAt: now,
          reversedByUserId: ownerId,
          reversalReason: trimmedReason,
        },
      });

      const reversedAllocs = await tx.paymentAllocation.updateMany({
        where: { ownerId, paymentId, isReversed: false },
        data: {
          isReversed: true,
          reversedAt: now,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'PAYMENT',
          entityId: paymentId,
          action: AuditAction.REVERSE,
          beforeSnapshot: {
            status: 'POSTED',
            amount: lockedPayment.amount.toFixed(2),
          },
          afterSnapshot: {
            status: 'REVERSED',
            reversedAllocationsCount: reversedAllocs.count,
            reversalReason: trimmedReason,
          },
          reason: trimmedReason,
        },
        tx,
      );
    });

    return this.findOne(ownerId, paymentId);
  }

  async findAll(
    ownerId: string,
    query: ListPaymentsQueryDto,
  ): Promise<PaginatedResponseWithSummary<PaymentDto, PaymentsListSummaryDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.fromDate) {
      dateFilter.gte = parseIsoDateToUtcMidnight(query.fromDate);
    }
    if (query.toDate) {
      dateFilter.lte = parseIsoDateToUtcMidnight(query.toDate);
    }

    const where: Prisma.PaymentWhereInput = {
      ownerId,
      ...(query.leaseId ? { leaseId: query.leaseId } : {}),
      ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      ...(query.propertyId ? { lease: { propertyId: query.propertyId } } : {}),
      ...(query.unitId ? { lease: { unitId: query.unitId } } : {}),
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.fromDate || query.toDate ? { paymentDate: dateFilter } : {}),
      ...(query.search && query.search.trim().length > 0
        ? {
            OR: [
              {
                tenant: {
                  fullName: {
                    contains: query.search.trim(),
                    mode: 'insensitive',
                  },
                },
              },
              {
                referenceNumber: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                notes: {
                  contains: query.search.trim(),
                  mode: 'insensitive',
                },
              },
              {
                lease: {
                  unit: {
                    unitNumber: {
                      contains: query.search.trim(),
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const paymentInclude = {
      tenant: { select: { fullName: true, phone: true } },
      lease: {
        select: {
          propertyId: true,
          unitId: true,
          property: { select: { name: true, address: true, city: true } },
          unit: { select: { unitNumber: true } },
        },
      },
      allocations: {
        include: {
          rentSchedule: {
            select: {
              periodStart: true,
              periodEnd: true,
              dueDate: true,
              amountDue: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' as const },
      },
    };

    // Fast SQL-paginated path when not filtering by derived unallocated credit (H2)
    if (!query.hasUnallocatedCredit) {
      const postedWhere: Prisma.PaymentWhereInput = {
        AND: [where, { status: 'POSTED' }],
      };
      const skip = (page - 1) * limit;

      const [total, pageRecords, collectedAgg, allocatedAgg] =
        await Promise.all([
          this.prisma.payment.count({ where }),
          this.prisma.payment.findMany({
            where,
            include: paymentInclude,
            orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
            skip,
            take: limit,
          }),
          this.prisma.payment.aggregate({
            where: postedWhere,
            _sum: { amount: true },
          }),
          this.prisma.paymentAllocation.aggregate({
            where: {
              ownerId,
              isReversed: false,
              payment: postedWhere,
            },
            _sum: { amount: true },
          }),
        ]);

      const collectedAmount = collectedAgg._sum.amount
        ? new Decimal(collectedAgg._sum.amount.toFixed(2))
        : ZERO_DECIMAL;
      const allocatedAmount = allocatedAgg._sum.amount
        ? new Decimal(allocatedAgg._sum.amount.toFixed(2))
        : ZERO_DECIMAL;
      const unallocatedAmount = Decimal.max(
        ZERO_DECIMAL,
        collectedAmount.minus(allocatedAmount),
      );

      return {
        data: pageRecords.map((r) => this.mapPaymentToDto(r)),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
        summary: {
          collectedAmount: toMoneyString(collectedAmount),
          allocatedAmount: toMoneyString(allocatedAmount),
          unallocatedAmount: toMoneyString(unallocatedAmount),
        },
      };
    }

    const records = await this.prisma.payment.findMany({
      where: { AND: [where, { status: 'POSTED' }] },
      include: paymentInclude,
      orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
    });

    const mapped = records
      .map((r) => this.mapPaymentToDto(r))
      .filter((p) => p.status === 'POSTED' && Number(p.unallocatedAmount) > 0);

    let collectedAmount = ZERO_DECIMAL;
    let allocatedAmount = ZERO_DECIMAL;
    let unallocatedAmount = ZERO_DECIMAL;
    for (const payment of mapped) {
      if (payment.status !== 'POSTED') {
        continue;
      }
      collectedAmount = collectedAmount.plus(payment.amount);
      allocatedAmount = allocatedAmount.plus(payment.allocatedAmount);
      unallocatedAmount = unallocatedAmount.plus(payment.unallocatedAmount);
    }

    const total = mapped.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const startIdx = (page - 1) * limit;

    return {
      data: mapped.slice(startIdx, startIdx + limit),
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
      summary: {
        collectedAmount: toMoneyString(collectedAmount),
        allocatedAmount: toMoneyString(allocatedAmount),
        unallocatedAmount: toMoneyString(unallocatedAmount),
      },
    };
  }

  async findOne(ownerId: string, paymentId: string): Promise<PaymentDetailDto> {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, ownerId },
      include: {
        owner: {
          select: { fullName: true, businessName: true, phone: true },
        },
        tenant: { select: { fullName: true, phone: true } },
        lease: {
          select: {
            propertyId: true,
            unitId: true,
            property: { select: { name: true, address: true, city: true } },
            unit: { select: { unitNumber: true } },
          },
        },
        receiptAttachment: true,
        allocations: {
          include: {
            rentSchedule: {
              select: {
                periodStart: true,
                periodEnd: true,
                dueDate: true,
                amountDue: true,
              },
            },
          },
          orderBy: { rentSchedule: { dueDate: 'asc' } },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const baseDto = this.mapPaymentToDto(payment);
    const entitlements = await this.entitlementsService.getEntitlements(ownerId);
    const canCustomBrand = entitlements.features.receiptBranding;

    const receiptAttachmentDto = payment.receiptAttachment
      ? await this.attachmentsService.toSignedDto(payment.receiptAttachment)
      : null;

    const allocationsDto: PaymentAllocationItemDto[] = payment.allocations.map(
      (a) => ({
        id: a.id,
        paymentId: a.paymentId,
        rentScheduleId: a.rentScheduleId,
        periodStart: toIsoDateString(a.rentSchedule.periodStart),
        periodEnd: toIsoDateString(a.rentSchedule.periodEnd),
        dueDate: toIsoDateString(a.rentSchedule.dueDate),
        scheduleAmountDue: toMoneyString(a.rentSchedule.amountDue),
        allocatedAmount: toMoneyString(a.amount),
        isReversed: a.isReversed,
        reversedAt: a.reversedAt ? a.reversedAt.toISOString() : null,
        createdAt: a.createdAt.toISOString(),
      }),
    );

    return {
      ...baseDto,
      landlordName: payment.owner.fullName,
      landlordBusinessName: canCustomBrand
        ? payment.owner.businessName
        : null,
      landlordPhone: payment.owner.phone,
      showPoweredByBranding: !canCustomBrand,
      propertyAddress: payment.lease.property.address,
      propertyCity: payment.lease.property.city,
      receiptShareToken: payment.receiptShareToken,
      receiptShareTokenExpiresAt: payment.receiptShareTokenExpiresAt
        ? payment.receiptShareTokenExpiresAt.toISOString()
        : null,
      receiptAttachment: receiptAttachmentDto,
      allocations: allocationsDto,
    };
  }

  async createOrTouchReceiptShareLink(
    ownerId: string,
    paymentId: string,
    dto: CreateReceiptShareLinkDto = {},
  ): Promise<PaymentDetailDto> {
    const existing = await this.prisma.payment.findFirst({
      where: { id: paymentId, ownerId },
      select: {
        id: true,
        status: true,
        receiptShareToken: true,
        receiptShareTokenExpiresAt: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Payment not found');
    }

    if (existing.status !== 'POSTED') {
      throw new ConflictException(
        'Cannot share a reversed payment as a valid receipt',
      );
    }

    const now = new Date();
    const hasUnexpiredToken = Boolean(
      existing.receiptShareToken &&
        (!existing.receiptShareTokenExpiresAt ||
          existing.receiptShareTokenExpiresAt.getTime() > now.getTime()),
    );

    if (hasUnexpiredToken && !dto.regenerate) {
      await this.prisma.payment.update({
        where: { id: existing.id },
        data: { receiptSharedAt: now },
      });
      return this.findOne(ownerId, paymentId);
    }

    const expiresInDays = dto.expiresInDays ?? DEFAULT_RECEIPT_SHARE_EXPIRY_DAYS;
    const shareToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(
      now.getTime() + expiresInDays * 24 * 60 * 60 * 1000,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: existing.id },
        data: {
          receiptShareToken: shareToken,
          receiptShareTokenExpiresAt: expiresAt,
          receiptSharedAt: now,
        },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'PAYMENT',
          entityId: existing.id,
          action: AuditAction.UPDATE,
          afterSnapshot: {
            receiptShareTokenExpiresAt: expiresAt.toISOString(),
            regenerated: Boolean(dto.regenerate),
          },
          reason: 'RECEIPT_SHARE_LINK_GENERATED',
        },
        tx,
      );
    });

    return this.findOne(ownerId, paymentId);
  }

  async revokeReceiptShareLink(
    ownerId: string,
    paymentId: string,
  ): Promise<PaymentDetailDto> {
    const existing = await this.prisma.payment.findFirst({
      where: { id: paymentId, ownerId },
      select: { id: true, receiptShareToken: true },
    });

    if (!existing) {
      throw new NotFoundException('Payment not found');
    }

    if (existing.receiptShareToken) {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: existing.id },
          data: {
            receiptShareToken: null,
            receiptShareTokenExpiresAt: null,
          },
        });

        await this.auditLogs.record(
          {
            ownerId,
            actorUserId: ownerId,
            entityType: 'PAYMENT',
            entityId: existing.id,
            action: AuditAction.UPDATE,
            reason: 'RECEIPT_SHARE_LINK_REVOKED',
          },
          tx,
        );
      });
    }

    return this.findOne(ownerId, paymentId);
  }

  async getPublicReceiptByToken(token: string): Promise<PublicPaymentReceiptDto> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new NotFoundException(
        'Receipt link is invalid or has been revoked',
      );
    }

    const payment = await this.prisma.payment.findUnique({
      where: { receiptShareToken: trimmed },
      include: {
        owner: {
          select: { fullName: true, businessName: true, phone: true },
        },
        tenant: { select: { fullName: true } },
        lease: {
          select: {
            property: { select: { name: true, address: true, city: true } },
            unit: { select: { unitNumber: true } },
          },
        },
        allocations: {
          include: {
            rentSchedule: {
              select: {
                periodStart: true,
                periodEnd: true,
                dueDate: true,
                amountDue: true,
              },
            },
          },
          orderBy: { rentSchedule: { dueDate: 'asc' } },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException(
        'Receipt link is invalid or has been revoked',
      );
    }

    if (
      payment.receiptShareTokenExpiresAt &&
      payment.receiptShareTokenExpiresAt.getTime() < Date.now()
    ) {
      throw new GoneException(
        'This receipt link has expired; ask the landlord to share a new link',
      );
    }

    const amountDec = new Decimal(payment.amount.toFixed(2));
    let validAllocated = ZERO_DECIMAL;
    const publicAllocations: PublicPaymentReceiptAllocationDto[] = [];

    if (payment.status === 'POSTED') {
      for (const alloc of payment.allocations) {
        if (!alloc.isReversed) {
          validAllocated = validAllocated.plus(alloc.amount.toFixed(2));
          publicAllocations.push({
            periodStart: toIsoDateString(alloc.rentSchedule.periodStart),
            periodEnd: toIsoDateString(alloc.rentSchedule.periodEnd),
            dueDate: toIsoDateString(alloc.rentSchedule.dueDate),
            scheduleAmountDue: toMoneyString(alloc.rentSchedule.amountDue),
            allocatedAmount: toMoneyString(alloc.amount),
          });
        }
      }
    }

    const unallocated =
      payment.status === 'POSTED'
        ? Decimal.max(ZERO_DECIMAL, amountDec.minus(validAllocated))
        : ZERO_DECIMAL;

    const entitlements = await this.entitlementsService.getEntitlements(
      payment.ownerId,
    );
    const canCustomBrand = entitlements.features.receiptBranding;

    return {
      receiptNumber: `RCP-${payment.id.slice(0, 8).toUpperCase()}`,
      status: payment.status as TransactionStatus,
      reversedAt: payment.reversedAt ? payment.reversedAt.toISOString() : null,
      reversalReason: payment.reversalReason,
      amount: toMoneyString(payment.amount),
      allocatedAmount: validAllocated.toFixed(2),
      unallocatedAmount: unallocated.toFixed(2),
      currency: (payment.currency as SupportedCurrency) || DEFAULT_CURRENCY,
      paymentDate: toIsoDateString(payment.paymentDate),
      paymentMethod: payment.paymentMethod as PaymentMethod,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
      tenantName: payment.tenant.fullName,
      propertyName: payment.lease.property.name,
      propertyAddress: payment.lease.property.address,
      propertyCity: payment.lease.property.city,
      unitNumber: payment.lease.unit.unitNumber,
      landlordName: payment.owner.fullName,
      landlordBusinessName: canCustomBrand ? payment.owner.businessName : null,
      landlordPhone: payment.owner.phone,
      showPoweredByBranding: !canCustomBrand,
      allocations: publicAllocations,
      expiresAt: payment.receiptShareTokenExpiresAt
        ? payment.receiptShareTokenExpiresAt.toISOString()
        : null,
    };
  }

  private async lockAndLoadLeaseScheduleStates(
    tx: Prisma.TransactionClient,
    ownerId: string,
    leaseId: string,
  ): Promise<AllocatableScheduleState[]> {
    // Acquire row-level locks in deterministic order to eliminate deadlocks
    await tx.$queryRaw`
      SELECT id
      FROM "rent_schedules"
      WHERE lease_id = ${leaseId}::uuid AND owner_id = ${ownerId}::uuid
      ORDER BY due_date ASC, period_start ASC, id ASC
      FOR UPDATE
    `;

    const schedules = await tx.rentSchedule.findMany({
      where: { leaseId, ownerId },
      include: {
        allocations: {
          where: {
            isReversed: false,
            payment: { status: 'POSTED' },
          },
          select: { amount: true },
        },
      },
      orderBy: [{ dueDate: 'asc' }, { periodStart: 'asc' }, { id: 'asc' }],
    });

    return schedules.map((s) => {
      let alreadyAllocated = ZERO_DECIMAL;
      for (const a of s.allocations) {
        alreadyAllocated = alreadyAllocated.plus(a.amount.toFixed(2));
      }

      return {
        id: s.id,
        dueDateIso: toIsoDateString(s.dueDate),
        periodStartIso: toIsoDateString(s.periodStart),
        amountDue: new Decimal(s.amountDue.toFixed(2)),
        alreadyAllocated,
        isVoided: s.isVoided,
      };
    });
  }
}
