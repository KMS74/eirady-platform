import { vi } from 'vitest';
import {
  ConflictException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '@/database/prisma.service.js';
import type { AttachmentsService } from '@/modules/attachments/attachments.service.js';
import type { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import type { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import { PaymentsService } from './payments.service.js';

describe('PaymentsService — Receipt Share Links & Public Receipt View', () => {
  const findFirst = vi.fn();
  const findUnique = vi.fn();
  const update = vi.fn();
  const auditRecord = vi.fn();
  const getEntitlements = vi.fn();

  const prisma = {
    payment: {
      findFirst,
      findUnique,
      update,
    },
    $transaction: vi.fn(
      async (cb: (tx: { payment: { update: typeof update } }) => unknown) =>
        cb({ payment: { update } }),
    ),
  } as unknown as PrismaService;

  const attachmentsService = {
    toSignedDto: vi.fn(),
  } as unknown as AttachmentsService;
  const auditLogs = { record: auditRecord } as unknown as AuditLogsService;
  const entitlementsService = {
    getEntitlements,
  } as unknown as EntitlementsService;

  let service: PaymentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    getEntitlements.mockResolvedValue({
      features: { receiptBranding: true },
    });
    service = new PaymentsService(
      prisma,
      attachmentsService,
      auditLogs,
      entitlementsService,
    );
  });

  it('rejects creating a share link for a REVERSED payment with 409 Conflict', async () => {
    findFirst.mockResolvedValueOnce({
      id: 'pay-1',
      status: 'REVERSED',
      receiptShareToken: null,
      receiptShareTokenExpiresAt: null,
    });

    await expect(
      service.createOrTouchReceiptShareLink('owner-1', 'pay-1', {}),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(update).not.toHaveBeenCalled();
  });

  it('reuses an active unexpired token and updates receiptSharedAt when regenerate is false', async () => {
    const futureExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    findFirst.mockResolvedValueOnce({
      id: 'pay-1',
      status: 'POSTED',
      receiptShareToken: 'existing-token-abc',
      receiptShareTokenExpiresAt: futureExpiry,
    });
    update.mockResolvedValueOnce({});
    const findOneSpy = vi
      .spyOn(service, 'findOne')
      .mockResolvedValueOnce({ id: 'pay-1' } as never);

    await service.createOrTouchReceiptShareLink('owner-1', 'pay-1', {});

    expect(update).toHaveBeenCalledWith({
      where: { id: 'pay-1' },
      data: { receiptSharedAt: expect.any(Date) },
    });
    expect(auditRecord).not.toHaveBeenCalled();
    expect(findOneSpy).toHaveBeenCalledWith('owner-1', 'pay-1');
  });

  it('generates a fresh 32-byte base64url token and records an audit log when none exists or regenerate=true', async () => {
    findFirst.mockResolvedValueOnce({
      id: 'pay-1',
      status: 'POSTED',
      receiptShareToken: 'old-token',
      receiptShareTokenExpiresAt: new Date(Date.now() + 10_000),
    });
    update.mockResolvedValueOnce({});
    vi.spyOn(service, 'findOne').mockResolvedValueOnce({ id: 'pay-1' } as never);

    await service.createOrTouchReceiptShareLink('owner-1', 'pay-1', {
      expiresInDays: 30,
      regenerate: true,
    });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'pay-1' },
      data: {
        receiptShareToken: expect.stringMatching(/^[A-Za-z0-9_-]{40,}$/),
        receiptShareTokenExpiresAt: expect.any(Date),
        receiptSharedAt: expect.any(Date),
      },
    });
    expect(auditRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'PAYMENT',
        entityId: 'pay-1',
        reason: 'RECEIPT_SHARE_LINK_GENERATED',
      }),
      expect.anything(),
    );
  });

  it('throws 404 NotFound for unknown/revoked public tokens and 410 Gone for expired tokens', async () => {
    findUnique.mockResolvedValueOnce(null);
    await expect(
      service.getPublicReceiptByToken('non-existent'),
    ).rejects.toBeInstanceOf(NotFoundException);

    findUnique.mockResolvedValueOnce({
      id: '12345678-aaaa-bbbb-cccc-1234567890ab',
      ownerId: 'owner-1',
      status: 'POSTED',
      amount: new Prisma.Decimal('10000.00'),
      currency: 'EGP',
      paymentDate: new Date('2026-12-10T00:00:00.000Z'),
      paymentMethod: 'INSTAPAY',
      referenceNumber: null,
      notes: null,
      reversedAt: null,
      reversalReason: null,
      receiptShareTokenExpiresAt: new Date(Date.now() - 60_000),
      owner: { fullName: 'Omar', businessName: null, phone: null },
      tenant: { fullName: 'Youssef' },
      lease: {
        property: { name: 'P', address: 'A', city: 'Cairo' },
        unit: { unitNumber: '101' },
      },
      allocations: [],
    });

    await expect(
      service.getPublicReceiptByToken('expired-token'),
    ).rejects.toBeInstanceOf(GoneException);
  });

  it('returns privacy-scoped PublicPaymentReceiptDto with no internal IDs or tenant phone', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'abcdef12-0000-4000-8000-000000000001',
      ownerId: 'owner-1',
      status: 'POSTED',
      amount: new Prisma.Decimal('30000.00'),
      currency: 'EGP',
      paymentDate: new Date('2026-12-10T00:00:00.000Z'),
      paymentMethod: 'BANK_TRANSFER',
      referenceNumber: 'NBE-100',
      notes: 'Paid on time',
      reversedAt: null,
      reversalReason: null,
      receiptShareTokenExpiresAt: new Date(Date.now() + 86_400_000),
      owner: {
        fullName: 'Omar El-Masry',
        businessName: 'El-Masry Estates',
        phone: '+201002345678',
      },
      tenant: { fullName: 'Youssef Adel' },
      lease: {
        property: {
          name: 'Zamalek Residence',
          address: '18 Brazil St',
          city: 'Cairo',
        },
        unit: { unitNumber: 'Apt 101' },
      },
      allocations: [
        {
          amount: new Prisma.Decimal('24000.00'),
          isReversed: false,
          rentSchedule: {
            periodStart: new Date('2026-12-01T00:00:00.000Z'),
            periodEnd: new Date('2026-12-31T00:00:00.000Z'),
            dueDate: new Date('2026-12-05T00:00:00.000Z'),
            amountDue: new Prisma.Decimal('24000.00'),
          },
        },
      ],
    });

    const dto = await service.getPublicReceiptByToken('valid-token');

    expect(dto.receiptNumber).toBe('RCP-ABCDEF12');
    expect(dto.allocatedAmount).toBe('24000.00');
    expect(dto.unallocatedAmount).toBe('6000.00');
    expect(dto.landlordBusinessName).toBe('El-Masry Estates');
    expect(dto.showPoweredByBranding).toBe(false);
    expect(dto.allocations).toHaveLength(1);
    expect('tenantPhone' in dto).toBe(false);
    expect('leaseId' in dto).toBe(false);
    expect('ownerId' in dto).toBe(false);
  });
});
