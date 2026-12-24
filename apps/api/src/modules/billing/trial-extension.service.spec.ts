import { ConflictException, ForbiddenException } from '@nestjs/common';
import {
  PlanCode,
  SubscriptionStatus,
  TrialExtensionFeatureKey,
  TrialExtensionPurchaseIntent,
} from '@pms/shared';
import { BillingService } from './billing.service';

const validFeedbackPayload = {
  rating: 5,
  favoriteFeatures: [
    TrialExtensionFeatureKey.AUTO_ALLOCATION,
    TrialExtensionFeatureKey.PDF_WHATSAPP_RECEIPTS,
  ],
  improvementFeedback: 'Need automated WhatsApp rent reminders',
  purchaseIntent: TrialExtensionPurchaseIntent.YES_READY,
};

describe('BillingService — Sandbox Trial Extension Request & Founder Review', () => {
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const subId = '22222222-2222-4222-8222-222222222222';
  const reqId = '33333333-3333-4333-8333-333333333333';

  const mockUser = {
    id: ownerId,
    email: 'landlord@example.eg',
    fullName: 'Karem Landlord',
    phone: '01157975233',
    preferredLanguage: 'ar',
  };

  let prisma: {
    user: { findUnique: jest.Mock };
    subscription: { update: jest.Mock; create: jest.Mock };
    notification: { create: jest.Mock };
    emailDispatch: { deleteMany: jest.Mock };
    trialExtensionRequest: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      delete: jest.Mock;
      updateMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let entitlements: { getEntitlements: jest.Mock };
  let mailService: {
    sendTrialExtensionFounderNotification: jest.Mock;
    sendTrialExtensionDecisionEmail: jest.Mock;
  };
  let service: BillingService;

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(mockUser) },
      subscription: {
        update: jest.fn(),
        create: jest.fn(),
      },
      notification: { create: jest.fn().mockResolvedValue({ id: 'notif-1' }) },
      emailDispatch: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
      trialExtensionRequest: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn((fn: (tx: unknown) => Promise<unknown>) =>
        fn(prisma),
      ),
    };

    entitlements = {
      getEntitlements: jest.fn(),
    };

    mailService = {
      sendTrialExtensionFounderNotification: jest
        .fn()
        .mockResolvedValue({ messageId: 'msg-founder', recipient: 'founder@example.eg' }),
      sendTrialExtensionDecisionEmail: jest
        .fn()
        .mockResolvedValue({ messageId: 'msg-landlord' }),
    };

    service = new BillingService(
      prisma as never,
      { get: jest.fn() } as never,
      entitlements as never,
      { log: jest.fn() } as never,
      { sendOnce: jest.fn() } as never,
      {} as never,
      { name: 'paymob' } as never,
      mailService as never,
    );
  });

  it('blocks trial extension request when billingMode is live', async () => {
    entitlements.getEntitlements.mockResolvedValue({
      billingMode: 'live',
      effectivePlan: PlanCode.PRO,
      status: SubscriptionStatus.TRIALING,
      daysRemainingInTrial: 3,
      usage: { properties: 1, units: 4 },
    });

    await expect(
      service.requestTrialExtension(ownerId, validFeedbackPayload),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks trial extension request when more than 5 days remain in trial', async () => {
    entitlements.getEntitlements.mockResolvedValue({
      billingMode: 'sandbox',
      effectivePlan: PlanCode.PRO,
      status: SubscriptionStatus.TRIALING,
      daysRemainingInTrial: 10,
      usage: { properties: 1, units: 2 },
    });

    await expect(
      service.requestTrialExtension(ownerId, validFeedbackPayload),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates pending request and notifies founder when <= 5 trial days remain in sandbox', async () => {
    const now = new Date();
    entitlements.getEntitlements.mockResolvedValue({
      billingMode: 'sandbox',
      effectivePlan: PlanCode.PRO,
      status: SubscriptionStatus.TRIALING,
      daysRemainingInTrial: 4,
      trialEndsAt: new Date(now.getTime() + 4 * 86400000).toISOString(),
      usage: { properties: 1, units: 5 },
    });

    prisma.trialExtensionRequest.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => ({
        id: reqId,
        ...data,
        grantedDays: null,
        grantedTrialEndsAt: null,
        decisionNote: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
      }),
    );

    const res = await service.requestTrialExtension(ownerId, {
      ...validFeedbackPayload,
      contactPhone: '01157975233',
    });

    expect(res.status).toBe('PENDING');
    expect(res.rating).toBe(5);
    expect(res.purchaseIntent).toBe(TrialExtensionPurchaseIntent.YES_READY);
    expect(res.referenceCode).toMatch(/^EXT-\d{4}-\d{6}$/);
    expect(
      mailService.sendTrialExtensionFounderNotification,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        landlordEmail: mockUser.email,
        activeUnits: 5,
        rating: 5,
        purchaseIntent: TrialExtensionPurchaseIntent.YES_READY,
        rawToken: expect.any(String),
      }),
    );
  });

  it('rejects duplicate pending request with ConflictException', async () => {
    entitlements.getEntitlements.mockResolvedValue({
      billingMode: 'sandbox',
      effectivePlan: PlanCode.FREE,
      status: SubscriptionStatus.EXPIRED,
      daysRemainingInTrial: null,
      usage: { properties: 1, units: 2 },
    });
    prisma.trialExtensionRequest.findFirst.mockResolvedValue({
      id: reqId,
      status: 'PENDING',
    });

    await expect(
      service.requestTrialExtension(ownerId, validFeedbackPayload),
    ).rejects.toThrow(ConflictException);
  });

  it('approves request, extends PRO trial, and emails landlord', async () => {
    const now = new Date();
    const pendingRow = {
      id: reqId,
      ownerId,
      referenceCode: 'EXT-2026-123456',
      status: 'PENDING',
      note: 'Please extend',
      contactPhone: '01157975233',
      activePropertiesAtRequest: 1,
      activeUnitsAtRequest: 6,
      reviewTokenExpiresAt: new Date(now.getTime() + 7 * 86400000),
      grantedDays: null,
      grantedTrialEndsAt: null,
      decisionNote: null,
      reviewedAt: null,
      createdAt: now,
      owner: {
        ...mockUser,
        subscription: {
          id: subId,
          plan: PlanCode.PRO,
          interval: null,
          status: SubscriptionStatus.EXPIRED,
          trialEndsAt: new Date(now.getTime() - 2 * 86400000),
          currentPeriodStart: null,
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        },
      },
    };

    const approvedRow = {
      ...pendingRow,
      status: 'APPROVED',
      grantedDays: 30,
      grantedTrialEndsAt: new Date(now.getTime() + 30 * 86400000),
      decisionNote: 'Welcome!',
      reviewedAt: now,
    };

    prisma.trialExtensionRequest.findUnique
      .mockResolvedValueOnce(pendingRow)
      .mockResolvedValueOnce(approvedRow);

    const summary = await service.decideTrialExtension({
      token: 'a'.repeat(64),
      decision: 'APPROVE',
      days: 30,
      decisionNote: 'Welcome!',
    });

    expect(summary.status).toBe('APPROVED');
    expect(summary.grantedDays).toBe(30);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: subId },
        data: expect.objectContaining({
          plan: PlanCode.PRO,
          status: SubscriptionStatus.TRIALING,
          cancelAtPeriodEnd: false,
        }),
      }),
    );
    expect(mailService.sendTrialExtensionDecisionEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: mockUser.email,
        approved: true,
        grantedDays: 30,
        decisionNote: 'Welcome!',
      }),
    );
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerId,
          entityType: 'TRIAL_EXTENSION_REQUEST',
          entityId: reqId,
        }),
      }),
    );
  });

  it('declines request without modifying subscription and emails landlord', async () => {
    const now = new Date();
    const pendingRow = {
      id: reqId,
      ownerId,
      referenceCode: 'EXT-2026-654321',
      status: 'PENDING',
      note: null,
      contactPhone: null,
      activePropertiesAtRequest: 1,
      activeUnitsAtRequest: 2,
      reviewTokenExpiresAt: new Date(now.getTime() + 7 * 86400000),
      grantedDays: null,
      grantedTrialEndsAt: null,
      decisionNote: null,
      reviewedAt: null,
      createdAt: now,
      owner: {
        ...mockUser,
        subscription: null,
      },
    };

    prisma.trialExtensionRequest.findUnique
      .mockResolvedValueOnce(pendingRow)
      .mockResolvedValueOnce({
        ...pendingRow,
        status: 'DECLINED',
        decisionNote: 'Not eligible right now',
        reviewedAt: now,
      });

    const summary = await service.decideTrialExtension({
      token: 'b'.repeat(64),
      decision: 'DECLINE',
      decisionNote: 'Not eligible right now',
    });

    expect(summary.status).toBe('DECLINED');
    expect(prisma.subscription.update).not.toHaveBeenCalled();
    expect(mailService.sendTrialExtensionDecisionEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: mockUser.email,
        approved: false,
        decisionNote: 'Not eligible right now',
      }),
    );
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerId,
          entityType: 'TRIAL_EXTENSION_REQUEST',
          entityId: reqId,
        }),
      }),
    );
  });

  it('rejects replaying an already-decided token with ConflictException', async () => {
    prisma.trialExtensionRequest.findUnique.mockResolvedValue({
      id: reqId,
      ownerId,
      referenceCode: 'EXT-2026-999999',
      status: 'APPROVED',
      reviewTokenExpiresAt: new Date(Date.now() + 86400000),
      owner: { ...mockUser, subscription: null },
    });

    await expect(
      service.decideTrialExtension({
        token: 'c'.repeat(64),
        decision: 'DECLINE',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
