import { vi } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import {
  BillingErrorCode,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import { PrismaService } from '../../database/prisma.service.js';
import { EntitlementsService } from './entitlements.service.js';
import {
  FeatureNotInPlanException,
  PlanLimitException,
} from './exceptions/entitlement.exceptions.js';

describe('EntitlementsService', () => {
  const mockPrisma = {
    subscription: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    unit: {
      count: vi.fn(),
    },
    property: {
      count: vi.fn(),
    },
    attachment: {
      aggregate: vi.fn(),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'sub-1' }]),
  };

  let service: EntitlementsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new EntitlementsService(mockPrisma as unknown as PrismaService);
  });

  it('enforces FREE unit cap (3 units) and recommends STARTER with HTTP 402 payload', async () => {
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      ownerId: 'owner-1',
      plan: PlanCode.PRO,
      interval: null,
      status: SubscriptionStatus.EXPIRED,
      trialEndsAt: new Date('2026-12-01T00:00:00Z'),
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });
    mockPrisma.unit.count.mockResolvedValue(3);
    mockPrisma.property.count.mockResolvedValue(1);
    mockPrisma.attachment.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 1024 },
    });

    await expect(
      service.assertCanCreateUnits('owner-1', 1),
    ).rejects.toMatchObject({
      status: HttpStatus.PAYMENT_REQUIRED,
    });

    try {
      await service.assertCanCreateUnits('owner-1', 1);
    } catch (err) {
      expect(err).toBeInstanceOf(PlanLimitException);
      const body = (err as PlanLimitException).getResponse() as Record<
        string,
        unknown
      >;
      expect(body['code']).toBe(BillingErrorCode.PLAN_LIMIT_REACHED);
      expect(body['entitlement']).toEqual({
        resource: 'units',
        limit: 3,
        current: 3,
        requested: 1,
        currentPlan: PlanCode.FREE,
        requiredPlan: PlanCode.STARTER,
      });
    }
  });

  it('allows unlimited properties on PRO while blocking reportsExport on FREE', async () => {
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: 'sub-pro',
      ownerId: 'owner-2',
      plan: PlanCode.PRO,
      interval: 'MONTHLY',
      status: SubscriptionStatus.ACTIVE,
      trialEndsAt: null,
      currentPeriodStart: new Date('2026-12-01T00:00:00Z'),
      currentPeriodEnd: new Date('2099-01-01T00:00:00Z'),
      cancelAtPeriodEnd: false,
    });
    mockPrisma.unit.count.mockResolvedValue(12);
    mockPrisma.property.count.mockResolvedValue(25);
    mockPrisma.attachment.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 0 },
    });

    await expect(
      service.assertCanCreateProperties('owner-2', 1),
    ).resolves.toBeUndefined();

    // Now test expired -> FREE feature block
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: 'sub-free',
      ownerId: 'owner-3',
      plan: PlanCode.FREE,
      interval: null,
      status: SubscriptionStatus.EXPIRED,
      trialEndsAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });

    await expect(
      service.assertFeature('owner-3', 'reportsExport'),
    ).rejects.toBeInstanceOf(FeatureNotInPlanException);
  });

  it('excludes archived properties units from active unit count and enforces property cap on unit/lease creation', async () => {
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: 'sub-free-multi',
      ownerId: 'owner-4',
      plan: PlanCode.FREE,
      interval: null,
      status: SubscriptionStatus.EXPIRED,
      trialEndsAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });
    // 2 active properties with 1 active unit each (total units = 2 <= 2, but properties = 2 > 1)
    mockPrisma.unit.count.mockResolvedValue(2);
    mockPrisma.property.count.mockResolvedValue(2);
    mockPrisma.attachment.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 1024 },
    });

    const ent = await service.getEntitlements('owner-4');
    expect(mockPrisma.unit.count).toHaveBeenCalledWith({
      where: {
        ownerId: 'owner-4',
        administrativeStatus: { not: 'ARCHIVED' },
        property: { status: { not: 'ARCHIVED' } },
      },
    });
    expect(ent.isOverPropertyLimit).toBe(true);
    expect(ent.isOverUnitLimit).toBe(false);
    expect(ent.isOverAnyLimit).toBe(true);

    // Even though units (2) <= 2, creating another unit or lease must reject with resource='properties'
    await expect(service.assertCanCreateUnits('owner-4', 1)).rejects.toMatchObject({
      status: HttpStatus.PAYMENT_REQUIRED,
    });

    try {
      await service.assertPortfolioWithinCapsForNewLease('owner-4');
      throw new Error('Expected PlanLimitException');
    } catch (err) {
      expect(err).toBeInstanceOf(PlanLimitException);
      const body = (err as PlanLimitException).getResponse() as Record<
        string,
        unknown
      >;
      expect(body['entitlement']).toEqual({
        resource: 'properties',
        limit: 1,
        current: 2,
        currentPlan: PlanCode.FREE,
        requiredPlan: PlanCode.STARTER,
      });
    }
  });

  it('uses TRIAL_DAYS_OVERRIDE when provisioning new subscriptions and exposes sandbox billing mode', async () => {
    const mockConfig = {
      get: vi.fn((key: string) => {
        const values: Record<string, unknown> = {
          BILLING_PROVIDER: 'paymob',
          PAYMOB_SECRET_KEY: 'egy_sk_test_pilot_key',
          BILLING_SANDBOX_ALLOW_CHECKOUT: true,
          TRIAL_DAYS_OVERRIDE: 60,
        };
        return values[key];
      }),
    };

    const pilotService = new EntitlementsService(
      mockPrisma as unknown as PrismaService,
      mockConfig as never,
    );

    const now = new Date('2026-12-19T00:00:00.000Z');
    const expectedTrialEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    mockPrisma.subscription.findUnique.mockResolvedValue(null);
    mockPrisma.subscription.create.mockResolvedValue({
      id: 'sub-pilot',
      ownerId: 'owner-pilot',
      plan: PlanCode.PRO,
      interval: null,
      status: SubscriptionStatus.TRIALING,
      trialEndsAt: expectedTrialEnd,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });
    mockPrisma.unit.count.mockResolvedValue(0);
    mockPrisma.property.count.mockResolvedValue(0);
    mockPrisma.attachment.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 0 },
    });

    const ent = await pilotService.getEntitlements('owner-pilot', now);

    expect(mockPrisma.subscription.create).toHaveBeenCalledWith({
      data: {
        ownerId: 'owner-pilot',
        plan: PlanCode.PRO,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt: expectedTrialEnd,
      },
    });
    expect(ent.billingMode).toBe('sandbox');
    expect(ent.checkoutEnabled).toBe(true);
    expect(ent.daysRemainingInTrial).toBe(60);
  });

  it.each([14, 12])(
    'decrements daysRemainingInTrial day by day over a %i-day trial and immediately falls back to FREE plan once expired',
    async (configuredDays) => {
      const MS_PER_DAY = 24 * 60 * 60 * 1000;
      const mockConfig = {
        get: vi.fn((key: string) =>
          key === 'TRIAL_DAYS_OVERRIDE' ? configuredDays : undefined,
        ),
      };

      const trialService = new EntitlementsService(
        mockPrisma as unknown as PrismaService,
        mockConfig as never,
      );

      const start = new Date('2026-12-01T10:00:00.000Z');
      const trialEndsAt = new Date(start.getTime() + configuredDays * MS_PER_DAY);

      // Simulate a DB row still marked TRIALING (before daily cron runs)
      mockPrisma.subscription.findUnique.mockResolvedValue({
        id: `sub-trial-${configuredDays}`,
        ownerId: `owner-trial-${configuredDays}`,
        plan: PlanCode.PRO,
        interval: null,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      });
      mockPrisma.unit.count.mockResolvedValue(3);
      mockPrisma.property.count.mockResolvedValue(1);
      mockPrisma.attachment.aggregate.mockResolvedValue({
        _sum: { sizeBytes: 0 },
      });

      // Verify day-by-day countdown while inside trial window
      for (let elapsed = 0; elapsed < configuredDays; elapsed += 1) {
        const now = new Date(start.getTime() + elapsed * MS_PER_DAY);
        const ent = await trialService.getEntitlements(
          `owner-trial-${configuredDays}`,
          now,
        );
        expect(ent.effectivePlan).toBe(PlanCode.PRO);
        expect(ent.status).toBe(SubscriptionStatus.TRIALING);
        expect(ent.daysRemainingInTrial).toBe(configuredDays - elapsed);
        expect(ent.features.reportsExport).toBe(true);
        expect(ent.limits.units).toBe(25);
      }

      // Immediately after configuredDays have passed (even before cron updates DB status):
      const afterExpiry = new Date(trialEndsAt.getTime() + 1_000);
      const expiredEnt = await trialService.getEntitlements(
        `owner-trial-${configuredDays}`,
        afterExpiry,
      );
      expect(expiredEnt.effectivePlan).toBe(PlanCode.FREE);
      expect(expiredEnt.status).toBe(SubscriptionStatus.EXPIRED);
      expect(expiredEnt.daysRemainingInTrial).toBeNull();
      expect(expiredEnt.limits.units).toBe(3);
      expect(expiredEnt.limits.properties).toBe(1);
      expect(expiredEnt.features.reportsExport).toBe(false);
    },
  );

  it('acquires a FOR UPDATE row lock on Subscription when tx is provided to quota assertions (H6)', async () => {
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: 'sub-lock',
      ownerId: 'owner-lock',
      plan: PlanCode.FREE,
      interval: null,
      status: SubscriptionStatus.EXPIRED,
      trialEndsAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    });
    mockPrisma.unit.count.mockResolvedValue(2);
    mockPrisma.property.count.mockResolvedValue(1);
    mockPrisma.attachment.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 0 },
    });

    await service.assertCanCreateUnits(
      'owner-lock',
      1,
      mockPrisma as unknown as Parameters<
        EntitlementsService['assertCanCreateUnits']
      >[2],
    );

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});
