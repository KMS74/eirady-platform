import {
  BadGatewayException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  BillingErrorCode,
  BillingInterval,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import { Prisma } from '@prisma/client';
import { BillingService } from './billing.service';

describe('BillingService — Pending Checkout Lifecycle & Duplicate Prevention', () => {
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const subId = '22222222-2222-4222-8222-222222222222';
  const inv1Id = '33333333-3333-4333-8333-333333333333';
  const inv2Id = '44444444-4444-4444-8444-444444444444';

  const futureDate = new Date(Date.now() + 25 * 60 * 1000);
  const now = new Date();

  const mockUser = {
    id: ownerId,
    email: 'landlord@example.eg',
    fullName: 'Karem Landlord',
    businessName: 'Karem Properties',
    phone: '+201012345678',
    preferredLanguage: 'ar',
  };

  const mockFreeSub = {
    id: subId,
    ownerId,
    plan: PlanCode.FREE,
    interval: null,
    status: SubscriptionStatus.EXPIRED,
    trialEndsAt: null,
    currentPeriodStart: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    provider: 'paymob',
    providerRef: null,
    createdAt: now,
    updatedAt: now,
  };

  function buildPendingInvoice(overrides: Record<string, unknown> = {}) {
    return {
      id: inv1Id,
      ownerId,
      subscriptionId: subId,
      customerName: 'Karem Properties',
      customerEmail: 'landlord@example.eg',
      number: 'EIR-2026-111111',
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
      listPrice: new Prisma.Decimal('349.00'),
      creditApplied: new Prisma.Decimal('0.00'),
      amount: new Prisma.Decimal('349.00'),
      currency: 'EGP',
      status: 'PENDING',
      provider: 'paymob',
      providerOrderId: 'ORD-111',
      providerTxnId: null,
      paymentMethodLabel: null,
      checkoutUrl: 'https://accept.paymob.com/unifiedcheckout/?clientSecret=cs_1',
      expiresAt: futureDate,
      periodStart: now,
      periodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      paidAt: null,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  let prisma: {
    user: { findUnique: jest.Mock };
    subscription: { findUnique: jest.Mock; update: jest.Mock };
    billingInvoice: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    billingWebhookEvent: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
      update: jest.Mock;
      create: jest.Mock;
    };
    notification: { create: jest.Mock };
    $transaction: jest.Mock;
  };
  let entitlements: {
    getRuntimeConfig: jest.Mock;
    ensureSubscriptionRecord: jest.Mock;
  };
  let auditLogs: { record: jest.Mock };
  let emailDispatch: { dispatchLifecycleEmailOnce: jest.Mock };
  let provider: {
    name: 'paymob';
    createCheckout: jest.Mock;
    parseWebhook: jest.Mock;
  };
  let service: BillingService;

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(mockUser) },
      subscription: {
        findUnique: jest.fn().mockResolvedValue(mockFreeSub),
        update: jest.fn().mockResolvedValue(mockFreeSub),
      },
      billingInvoice: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue({ periodEnd: futureDate }),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      billingWebhookEvent: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({ id: 'evt-1' }),
        update: jest.fn().mockResolvedValue({ id: 'evt-1' }),
        create: jest.fn().mockResolvedValue({ id: 'evt-bad' }),
      },
      notification: { create: jest.fn().mockResolvedValue({ id: 'notif-1' }) },
      $transaction: jest.fn(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return (arg as (tx: typeof prisma) => Promise<unknown>)(prisma);
        }
        return Promise.all(arg as Promise<unknown>[]);
      }),
    };

    entitlements = {
      getRuntimeConfig: jest.fn().mockReturnValue({
        billingMode: 'sandbox',
        checkoutEnabled: true,
        trialDays: 14,
      }),
      ensureSubscriptionRecord: jest.fn().mockResolvedValue(mockFreeSub),
    };

    auditLogs = { record: jest.fn().mockResolvedValue(undefined) };
    emailDispatch = {
      dispatchLifecycleEmailOnce: jest.fn().mockResolvedValue(undefined),
    };
    provider = {
      name: 'paymob',
      createCheckout: jest.fn().mockResolvedValue({
        provider: 'paymob',
        checkoutUrl: 'https://accept.paymob.com/unifiedcheckout/?clientSecret=cs_new',
        providerOrderId: 'ORD-NEW',
      }),
      parseWebhook: jest.fn(),
    };

    const configService = {
      get: jest.fn((key: string) =>
        key === 'CHECKOUT_SESSION_TTL_MINUTES' ? 30 : undefined,
      ),
    };

    service = new BillingService(
      prisma as never,
      configService as never,
      entitlements as never,
      auditLogs as never,
      emailDispatch as never,
      {} as never,
      provider as never,
    );
  });

  it('resumes an existing unexpired PENDING invoice for the same plan & interval without creating a duplicate', async () => {
    const existing = buildPendingInvoice();
    prisma.billingInvoice.findFirst.mockResolvedValue(existing);

    const res = await service.startCheckout(ownerId, {
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
    });

    expect(res.resumed).toBe(true);
    expect(res.invoice.id).toBe(inv1Id);
    expect(res.checkoutUrl).toBe(existing.checkoutUrl);
    expect(prisma.billingInvoice.create).not.toHaveBeenCalled();
    expect(provider.createCheckout).not.toHaveBeenCalled();
  });

  it('throws 409 PENDING_CHECKOUT_EXISTS when starting a different plan while another PENDING invoice is active', async () => {
    const existing = buildPendingInvoice({
      plan: PlanCode.BUSINESS,
      interval: BillingInterval.ANNUAL,
      amount: new Prisma.Decimal('7990.00'),
    });
    prisma.billingInvoice.findFirst.mockResolvedValue(existing);

    await expect(
      service.startCheckout(ownerId, {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
      }),
    ).rejects.toThrow(ConflictException);

    try {
      await service.startCheckout(ownerId, {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
      });
    } catch (err) {
      const body = (err as ConflictException).getResponse() as Record<
        string,
        unknown
      >;
      expect(body['code']).toBe(BillingErrorCode.PENDING_CHECKOUT_EXISTS);
      expect((body['pendingInvoice'] as { id: string }).id).toBe(inv1Id);
    }

    expect(prisma.billingInvoice.create).not.toHaveBeenCalled();
  });

  it('expires the previous PENDING invoice and creates a new session with 1800s Paymob TTL when replacePending=true', async () => {
    const existing = buildPendingInvoice({
      plan: PlanCode.BUSINESS,
      interval: BillingInterval.ANNUAL,
      amount: new Prisma.Decimal('7990.00'),
    });
    const newlyCreated = buildPendingInvoice({
      id: inv2Id,
      number: 'EIR-2026-222222',
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
      amount: new Prisma.Decimal('349.00'),
      checkoutUrl: null,
      providerOrderId: null,
    });
    const finalized = {
      ...newlyCreated,
      providerOrderId: 'ORD-NEW',
      checkoutUrl:
        'https://accept.paymob.com/unifiedcheckout/?clientSecret=cs_new',
    };

    prisma.billingInvoice.findFirst.mockResolvedValue(existing);
    prisma.billingInvoice.create.mockResolvedValue(newlyCreated);
    prisma.billingInvoice.update
      .mockResolvedValueOnce({ ...existing, status: 'EXPIRED', checkoutUrl: null })
      .mockResolvedValueOnce(finalized);

    const res = await service.startCheckout(ownerId, {
      plan: PlanCode.PRO,
      interval: BillingInterval.MONTHLY,
      replacePending: true,
    });

    expect(res.resumed).toBe(false);
    expect(res.invoice.id).toBe(inv2Id);
    expect(provider.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: inv2Id,
        expirationSeconds: 1800,
      }),
    );
    expect(prisma.billingInvoice.update).toHaveBeenCalledWith({
      where: { id: inv1Id },
      data: { status: 'EXPIRED', checkoutUrl: null },
    });
  });

  it('marks newly created PENDING invoice as FAILED if Paymob checkout initialization fails', async () => {
    const newlyCreated = buildPendingInvoice({
      id: inv2Id,
      checkoutUrl: null,
      providerOrderId: null,
    });
    prisma.billingInvoice.create.mockResolvedValue(newlyCreated);
    prisma.billingInvoice.update.mockResolvedValue({
      ...newlyCreated,
      status: 'FAILED',
    });
    provider.createCheckout.mockRejectedValue(
      new BadGatewayException('Paymob unreachable'),
    );

    await expect(
      service.startCheckout(ownerId, {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
      }),
    ).rejects.toThrow(BadGatewayException);

    expect(prisma.billingInvoice.update).toHaveBeenCalledWith({
      where: { id: inv2Id },
      data: { status: 'FAILED', checkoutUrl: null },
    });
  });

  it('cancels an active PENDING invoice to EXPIRED and rejects canceling a PAID invoice', async () => {
    const pending = buildPendingInvoice();
    prisma.billingInvoice.findFirst.mockResolvedValueOnce(pending);
    prisma.billingInvoice.update.mockResolvedValueOnce({
      ...pending,
      status: 'EXPIRED',
      checkoutUrl: null,
    });

    const canceled = await service.cancelPendingInvoice(ownerId, inv1Id);
    expect(canceled.status).toBe('EXPIRED');
    expect(canceled.checkoutUrl).toBeNull();

    const paid = buildPendingInvoice({ status: 'PAID', checkoutUrl: null });
    prisma.billingInvoice.findFirst.mockResolvedValueOnce(paid);

    await expect(
      service.cancelPendingInvoice(ownerId, inv1Id),
    ).rejects.toThrow(ConflictException);
  });

  it('settles a late valid success webhook even if the invoice was already marked EXPIRED, and expires any other PENDING invoice', async () => {
    const expiredInvoice = buildPendingInvoice({
      status: 'EXPIRED',
      checkoutUrl: null,
    });
    prisma.billingInvoice.findFirst.mockResolvedValue(expiredInvoice);
    prisma.billingInvoice.updateMany
      .mockResolvedValueOnce({ count: 1 }) // claim PAID
      .mockResolvedValueOnce({ count: 1 }); // expire any newer PENDING invoice
    prisma.billingInvoice.update.mockResolvedValue({
      ...expiredInvoice,
      status: 'PAID',
    });

    provider.parseWebhook.mockReturnValue({
      provider: 'paymob',
      hmacValid: true,
      eventKey: 'paymob:999111:paid',
      invoiceReference: inv1Id,
      providerOrderId: 'ORD-111',
      providerTxnId: '999111',
      success: true,
      pending: false,
      amountCents: 34900,
      currency: 'EGP',
      paymentMethodLabel: 'MasterCard •••• 2346',
    });

    const res = await service.handleWebhook({
      body: { obj: { id: 999111 } },
      query: { hmac: 'valid' },
    });

    expect(res).toEqual({ received: true, status: 'PAID' });
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: subId },
        data: expect.objectContaining({
          plan: PlanCode.PRO,
          status: SubscriptionStatus.ACTIVE,
        }),
      }),
    );
    expect(prisma.billingInvoice.updateMany).toHaveBeenNthCalledWith(2, {
      where: {
        ownerId,
        status: 'PENDING',
        id: { not: inv1Id },
      },
      data: {
        status: 'EXPIRED',
        checkoutUrl: null,
      },
    });
  });

  it('rejects invalid-HMAC webhooks with 401 without persisting untrusted JSON payloads to DB (H5)', async () => {
    provider.parseWebhook.mockReturnValue({
      provider: 'paymob',
      hmacValid: false,
      eventKey: 'paymob:forged:failed',
      invoiceReference: null,
      providerOrderId: 'FORGED-1',
      providerTxnId: 'FORGED-TX',
      success: false,
      pending: false,
      amountCents: 0,
      currency: 'EGP',
      paymentMethodLabel: null,
    });

    await expect(
      service.handleWebhook({
        body: { hugeUntrustedPayload: 'x'.repeat(1000) },
        query: { hmac: 'invalid' },
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.billingWebhookEvent.create).not.toHaveBeenCalled();
    expect(prisma.billingWebhookEvent.upsert).not.toHaveBeenCalled();
  });
});
