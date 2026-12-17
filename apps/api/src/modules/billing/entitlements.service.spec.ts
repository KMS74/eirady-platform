import { HttpStatus } from '@nestjs/common';
import {
  BillingErrorCode,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import { PrismaService } from '../../database/prisma.service';
import { EntitlementsService } from './entitlements.service';
import {
  FeatureNotInPlanException,
  PlanLimitException,
} from './exceptions/entitlement.exceptions';

describe('EntitlementsService', () => {
  const mockPrisma = {
    subscription: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    unit: {
      count: jest.fn(),
    },
    property: {
      count: jest.fn(),
    },
    attachment: {
      aggregate: jest.fn(),
    },
  };

  let service: EntitlementsService;

  beforeEach(() => {
    jest.clearAllMocks();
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
});
