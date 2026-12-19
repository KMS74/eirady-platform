import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type BillingInterval,
  type EntitlementsDto,
  type FeatureKey,
  getMinimumPlanForFeature,
  getMinimumPlanForLimit,
  PLANS,
  PlanCode,
  SubscriptionStatus,
  TRIAL_PLAN,
} from '@pms/shared';
import type { EnvConfig } from '../../config/env.config';
import { PrismaService } from '../../database/prisma.service';
import { resolveBillingRuntimeConfig } from './domain/billing-mode';
import {
  computeDaysRemaining,
  computeGraceEndsAt,
  resolveEffectivePlan,
  type SubscriptionStateSnapshot,
} from './domain/subscription-state';
import {
  FeatureNotInPlanException,
  PlanLimitException,
} from './exceptions/entitlement.exceptions';

const BYTES_PER_MIB = 1024 * 1024;

@Injectable()
export class EntitlementsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    private readonly configService?: ConfigService<EnvConfig, true>,
  ) {}

  getRuntimeConfig() {
    return resolveBillingRuntimeConfig({
      billingProvider:
        this.configService?.get('BILLING_PROVIDER', { infer: true }) ?? 'mock',
      billingMode: this.configService?.get('BILLING_MODE', { infer: true }),
      paymobSecretKey: this.configService?.get('PAYMOB_SECRET_KEY', {
        infer: true,
      }),
      sandboxAllowCheckout: this.configService?.get(
        'BILLING_SANDBOX_ALLOW_CHECKOUT',
        { infer: true },
      ),
      trialDaysOverride: this.configService?.get('TRIAL_DAYS_OVERRIDE', {
        infer: true,
      }),
    });
  }

  async ensureSubscriptionRecord(ownerId: string, now = new Date()) {
    const existing = await this.prisma.subscription.findUnique({
      where: { ownerId },
    });
    if (existing) {
      return existing;
    }

    const { trialDays } = this.getRuntimeConfig();

    return this.prisma.subscription.create({
      data: {
        ownerId,
        plan: TRIAL_PLAN,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt: new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000),
      },
    });
  }

  async getEntitlements(
    ownerId: string,
    now = new Date(),
  ): Promise<EntitlementsDto> {
    const [sub, activeUnits, activeProperties, storageAgg] = await Promise.all([
      this.ensureSubscriptionRecord(ownerId, now),
      // Only active (non-archived) units inside non-archived properties count against active unit cap
      this.prisma.unit.count({
        where: {
          ownerId,
          administrativeStatus: { not: 'ARCHIVED' },
          property: { status: { not: 'ARCHIVED' } },
        },
      }),
      this.prisma.property.count({
        where: {
          ownerId,
          status: { not: 'ARCHIVED' },
        },
      }),
      this.prisma.attachment.aggregate({
        where: { ownerId },
        _sum: { sizeBytes: true },
      }),
    ]);

    const snapshot: SubscriptionStateSnapshot = {
      id: sub.id,
      plan: sub.plan as PlanCode,
      interval: (sub.interval as BillingInterval | null) ?? null,
      status: sub.status as SubscriptionStatus,
      trialEndsAt: sub.trialEndsAt,
      currentPeriodStart: sub.currentPeriodStart,
      currentPeriodEnd: sub.currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    };

    const effectivePlan = resolveEffectivePlan(snapshot, now);
    const planDef = PLANS[effectivePlan];
    const storageBytes = storageAgg._sum.sizeBytes ?? 0;
    const storageMb = Number((storageBytes / BYTES_PER_MIB).toFixed(2));

    const graceEndsAt =
      (snapshot.status === SubscriptionStatus.PAST_DUE ||
        (snapshot.status === SubscriptionStatus.ACTIVE &&
          !snapshot.cancelAtPeriodEnd &&
          snapshot.currentPeriodEnd &&
          now.getTime() >= snapshot.currentPeriodEnd.getTime())) &&
      snapshot.currentPeriodEnd
        ? computeGraceEndsAt(snapshot.currentPeriodEnd)
        : null;

    const isOverPropertyLimit =
      planDef.limits.properties !== null &&
      activeProperties > planDef.limits.properties;
    const isOverUnitLimit =
      planDef.limits.units !== null && activeUnits > planDef.limits.units;
    const isOverStorageLimit =
      storageBytes > planDef.limits.storageMb * BYTES_PER_MIB;
    const isOverAnyLimit =
      isOverPropertyLimit || isOverUnitLimit || isOverStorageLimit;

    const { billingMode, checkoutEnabled } = this.getRuntimeConfig();

    return {
      effectivePlan,
      subscribedPlan: snapshot.plan,
      status: snapshot.status,
      interval: snapshot.interval,
      trialEndsAt: snapshot.trialEndsAt
        ? snapshot.trialEndsAt.toISOString()
        : null,
      currentPeriodStart: snapshot.currentPeriodStart
        ? snapshot.currentPeriodStart.toISOString()
        : null,
      currentPeriodEnd: snapshot.currentPeriodEnd
        ? snapshot.currentPeriodEnd.toISOString()
        : null,
      graceEndsAt: graceEndsAt ? graceEndsAt.toISOString() : null,
      cancelAtPeriodEnd: snapshot.cancelAtPeriodEnd,
      daysRemainingInTrial:
        snapshot.status === SubscriptionStatus.TRIALING
          ? computeDaysRemaining(snapshot.trialEndsAt, now)
          : null,
      daysRemainingInPeriod:
        snapshot.status === SubscriptionStatus.ACTIVE ||
        snapshot.status === SubscriptionStatus.CANCELED
          ? computeDaysRemaining(snapshot.currentPeriodEnd, now)
          : null,
      daysRemainingInGrace: graceEndsAt
        ? computeDaysRemaining(graceEndsAt, now)
        : null,
      billingMode,
      checkoutEnabled,
      limits: planDef.limits,
      usage: {
        units: activeUnits,
        properties: activeProperties,
        storageBytes,
        storageMb,
      },
      features: planDef.features,
      isOverPropertyLimit,
      isOverUnitLimit,
      isOverStorageLimit,
      isOverAnyLimit,
    };
  }

  async assertCanCreateProperties(
    ownerId: string,
    additionalCount = 1,
  ): Promise<void> {
    const ent = await this.getEntitlements(ownerId);
    const limit = ent.limits.properties;
    if (limit === null) {
      return;
    }

    const desired = ent.usage.properties + additionalCount;
    if (desired > limit) {
      throw new PlanLimitException({
        resource: 'properties',
        limit,
        current: ent.usage.properties,
        requested: additionalCount,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit('properties', desired),
      });
    }
  }

  async assertCanCreateUnits(
    ownerId: string,
    additionalCount = 1,
  ): Promise<void> {
    const ent = await this.getEntitlements(ownerId);

    // If the portfolio currently exceeds the property cap after a downgrade,
    // block adding new active units until properties are archived or the plan is upgraded.
    if (ent.limits.properties !== null && ent.isOverPropertyLimit) {
      throw new PlanLimitException({
        resource: 'properties',
        limit: ent.limits.properties,
        current: ent.usage.properties,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit(
          'properties',
          ent.usage.properties,
        ),
      });
    }

    const limit = ent.limits.units;
    if (limit === null) {
      return;
    }

    const desired = ent.usage.units + additionalCount;
    if (desired > limit) {
      throw new PlanLimitException({
        resource: 'units',
        limit,
        current: ent.usage.units,
        requested: additionalCount,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit('units', desired),
      });
    }
  }

  /**
   * Soft downgrade policy on new lease creation & draft activation:
   * Landlords within their active property & unit limits can freely create/activate leases.
   * If a downgraded portfolio exceeds the effective plan's property or unit cap,
   * existing active leases & payments keep working (including endDate extensions),
   * while creating or activating new leases requires upgrading or archiving extra properties/units.
   */
  async assertPortfolioWithinCapsForNewLease(ownerId: string): Promise<void> {
    const ent = await this.getEntitlements(ownerId);

    if (ent.limits.properties !== null && ent.isOverPropertyLimit) {
      throw new PlanLimitException({
        resource: 'properties',
        limit: ent.limits.properties,
        current: ent.usage.properties,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit(
          'properties',
          ent.usage.properties,
        ),
      });
    }

    if (ent.limits.units !== null && ent.isOverUnitLimit) {
      throw new PlanLimitException({
        resource: 'units',
        limit: ent.limits.units,
        current: ent.usage.units,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit('units', ent.usage.units),
      });
    }
  }

  async assertStorageAvailable(
    ownerId: string,
    additionalBytes: number,
  ): Promise<void> {
    const ent = await this.getEntitlements(ownerId);
    const maxBytes = ent.limits.storageMb * BYTES_PER_MIB;
    const desiredBytes = ent.usage.storageBytes + additionalBytes;

    if (desiredBytes > maxBytes) {
      const desiredMb = Math.ceil(desiredBytes / BYTES_PER_MIB);
      throw new PlanLimitException({
        resource: 'storageMb',
        limit: ent.limits.storageMb,
        current: Math.ceil(ent.usage.storageMb),
        requested: Math.max(1, Math.ceil(additionalBytes / BYTES_PER_MIB)),
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForLimit('storageMb', desiredMb),
      });
    }
  }

  async assertFeature(ownerId: string, feature: FeatureKey): Promise<void> {
    const ent = await this.getEntitlements(ownerId);
    if (!ent.features[feature]) {
      throw new FeatureNotInPlanException({
        feature,
        currentPlan: ent.effectivePlan,
        requiredPlan: getMinimumPlanForFeature(feature),
      });
    }
  }
}
