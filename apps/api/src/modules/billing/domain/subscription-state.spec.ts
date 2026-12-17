import {
  BillingInterval,
  NotificationType,
  PlanCode,
  SubscriptionStatus,
} from '@pms/shared';
import {
  addBillingInterval,
  computeCheckoutQuote,
  computeGraceEndsAt,
  computeSettledPeriod,
  evaluateDailyLifecycleTransition,
  resolveEffectivePlan,
  type SubscriptionStateSnapshot,
} from './subscription-state';

describe('SubscriptionState Domain Engine', () => {
  const baseDate = new Date('2026-12-15T10:00:00.000Z');

  describe('resolveEffectivePlan', () => {
    it('returns FREE when subscription is null or plan is FREE', () => {
      expect(resolveEffectivePlan(null, baseDate)).toBe(PlanCode.FREE);
      expect(
        resolveEffectivePlan(
          {
            plan: PlanCode.FREE,
            interval: null,
            status: SubscriptionStatus.ACTIVE,
            trialEndsAt: null,
            currentPeriodStart: null,
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
          },
          baseDate,
        ),
      ).toBe(PlanCode.FREE);
    });

    it('returns subscribed plan during active trial and FREE once trial timestamp passes', () => {
      const sub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: null,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt: new Date('2026-12-20T10:00:00.000Z'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      };

      expect(resolveEffectivePlan(sub, baseDate)).toBe(PlanCode.PRO);
      expect(
        resolveEffectivePlan(sub, new Date('2026-12-20T10:00:00.000Z')),
      ).toBe(PlanCode.FREE);
    });

    it('preserves paid plan during 3-day grace window after period end unless cancelAtPeriodEnd is set', () => {
      const periodEnd = new Date('2026-12-15T00:00:00.000Z');
      const activeSub: SubscriptionStateSnapshot = {
        plan: PlanCode.STARTER,
        interval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
        trialEndsAt: null,
        currentPeriodStart: new Date('2026-11-15T00:00:00.000Z'),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      };

      // Within 3-day grace window -> still STARTER
      expect(
        resolveEffectivePlan(activeSub, new Date('2026-12-17T12:00:00.000Z')),
      ).toBe(PlanCode.STARTER);

      // Exactly at grace end (periodEnd + 3 days) -> FREE
      const graceEnd = computeGraceEndsAt(periodEnd)!;
      expect(resolveEffectivePlan(activeSub, graceEnd)).toBe(PlanCode.FREE);

      // If cancelAtPeriodEnd is true -> no grace period after periodEnd
      expect(
        resolveEffectivePlan(
          { ...activeSub, status: SubscriptionStatus.CANCELED, cancelAtPeriodEnd: true },
          new Date('2026-12-14T23:59:59.000Z'),
        ),
      ).toBe(PlanCode.STARTER);
      expect(
        resolveEffectivePlan(
          { ...activeSub, status: SubscriptionStatus.CANCELED, cancelAtPeriodEnd: true },
          new Date('2026-12-15T00:01:00.000Z'),
        ),
      ).toBe(PlanCode.FREE);
    });

    it('keeps plan active in PAST_DUE while inside grace window and drops to FREE after', () => {
      const periodEnd = new Date('2026-12-15T00:00:00.000Z');
      const pastDueSub: SubscriptionStateSnapshot = {
        plan: PlanCode.BUSINESS,
        interval: BillingInterval.ANNUAL,
        status: SubscriptionStatus.PAST_DUE,
        trialEndsAt: null,
        currentPeriodStart: new Date('2025-12-15T00:00:00.000Z'),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      };

      expect(
        resolveEffectivePlan(pastDueSub, new Date('2026-12-17T23:59:00.000Z')),
      ).toBe(PlanCode.BUSINESS);
      expect(
        resolveEffectivePlan(pastDueSub, new Date('2026-12-18T00:00:00.000Z')),
      ).toBe(PlanCode.FREE);
    });
  });

  describe('addBillingInterval', () => {
    it('clamps month-end dates cleanly across leap/non-leap February', () => {
      const jan31 = new Date('2027-01-31T08:30:00.000Z');
      const nextMonth = addBillingInterval(jan31, BillingInterval.MONTHLY);
      expect(nextMonth.toISOString()).toBe('2027-02-28T08:30:00.000Z');

      const nextYear = addBillingInterval(jan31, BillingInterval.ANNUAL);
      expect(nextYear.toISOString()).toBe('2028-01-31T08:30:00.000Z');
    });
  });

  describe('computeCheckoutQuote & computeSettledPeriod', () => {
    it('charges full price starting immediately when upgrading from TRIALING', () => {
      const trialSub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: null,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt: new Date('2026-12-25T00:00:00.000Z'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      };

      const quote = computeCheckoutQuote(
        trialSub,
        PlanCode.STARTER,
        BillingInterval.MONTHLY,
        baseDate,
      );

      expect(quote.listPrice.toFixed(2)).toBe('149.00');
      expect(quote.creditApplied.toFixed(2)).toBe('0.00');
      expect(quote.amountDue.toFixed(2)).toBe('149.00');
      expect(quote.periodStart.toISOString()).toBe(baseDate.toISOString());
      expect(quote.isStackedRenewal).toBe(false);
    });

    it('stacks renewal period onto currentPeriodEnd when renewing same active plan early', () => {
      const periodEnd = new Date('2026-12-25T10:00:00.000Z');
      const activeSub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
        trialEndsAt: null,
        currentPeriodStart: new Date('2026-11-25T10:00:00.000Z'),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      };

      const quote = computeCheckoutQuote(
        activeSub,
        PlanCode.PRO,
        BillingInterval.MONTHLY,
        baseDate,
      );

      expect(quote.isStackedRenewal).toBe(true);
      expect(quote.amountDue.toFixed(2)).toBe('349.00');
      expect(quote.periodStart.toISOString()).toBe(periodEnd.toISOString());
      expect(quote.periodEnd.toISOString()).toBe('2027-01-25T10:00:00.000Z');

      const settled = computeSettledPeriod(
        activeSub,
        PlanCode.PRO,
        BillingInterval.MONTHLY,
        baseDate,
      );
      expect(settled.periodStart.toISOString()).toBe(periodEnd.toISOString());
      expect(settled.periodEnd.toISOString()).toBe('2027-01-25T10:00:00.000Z');
    });

    it('applies prorated unused credit when upgrading from STARTER to PRO mid-cycle', () => {
      const periodStart = new Date('2026-12-01T00:00:00.000Z');
      const periodEnd = new Date('2026-12-31T00:00:00.000Z'); // 30 days
      const midCycle = new Date('2026-12-16T00:00:00.000Z'); // 15 days remaining (50%)

      const starterSub: SubscriptionStateSnapshot = {
        plan: PlanCode.STARTER,
        interval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
        trialEndsAt: null,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      };

      const quote = computeCheckoutQuote(
        starterSub,
        PlanCode.PRO,
        BillingInterval.MONTHLY,
        midCycle,
      );

      expect(quote.isProratedUpgrade).toBe(true);
      expect(quote.listPrice.toFixed(2)).toBe('349.00');
      expect(quote.creditApplied.toFixed(2)).toBe('74.50'); // 50% of 149.00
      expect(quote.amountDue.toFixed(2)).toBe('274.50');
    });

    it('rejects purchasing a lower tier while a higher paid period is still active', () => {
      const proSub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
        trialEndsAt: null,
        currentPeriodStart: new Date('2026-12-01T00:00:00.000Z'),
        currentPeriodEnd: new Date('2026-12-31T00:00:00.000Z'),
        cancelAtPeriodEnd: false,
      };

      expect(() =>
        computeCheckoutQuote(
          proSub,
          PlanCode.STARTER,
          BillingInterval.MONTHLY,
          baseDate,
        ),
      ).toThrow(/lower tier/i);
    });
  });

  describe('evaluateDailyLifecycleTransition', () => {
    it('emits 3-day trial reminder and transitions expired trial to EXPIRED', () => {
      const trialSub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: null,
        status: SubscriptionStatus.TRIALING,
        trialEndsAt: new Date('2026-12-18T10:00:00.000Z'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      };

      const reminder = evaluateDailyLifecycleTransition(trialSub, baseDate);
      expect(reminder.nextStatus).toBeUndefined();
      expect(reminder.notification?.type).toBe(
        NotificationType.SUBSCRIPTION_TRIAL_ENDING,
      );

      const expired = evaluateDailyLifecycleTransition(
        trialSub,
        new Date('2026-12-18T10:01:00.000Z'),
      );
      expect(expired.nextStatus).toBe(SubscriptionStatus.EXPIRED);
      expect(expired.notification?.type).toBe(
        NotificationType.SUBSCRIPTION_TRIAL_EXPIRED,
      );
    });

    it('transitions ACTIVE -> PAST_DUE on period end, and PAST_DUE -> EXPIRED after 3-day grace', () => {
      const periodEnd = new Date('2026-12-15T00:00:00.000Z');
      const activeSub: SubscriptionStateSnapshot = {
        plan: PlanCode.PRO,
        interval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
        trialEndsAt: null,
        currentPeriodStart: new Date('2026-11-15T00:00:00.000Z'),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      };

      const toPastDue = evaluateDailyLifecycleTransition(
        activeSub,
        new Date('2026-12-15T06:30:00.000Z'),
      );
      expect(toPastDue.nextStatus).toBe(SubscriptionStatus.PAST_DUE);
      expect(toPastDue.notification?.type).toBe(
        NotificationType.SUBSCRIPTION_PAST_DUE,
      );

      const pastDueSub: SubscriptionStateSnapshot = {
        ...activeSub,
        status: SubscriptionStatus.PAST_DUE,
      };
      const toExpired = evaluateDailyLifecycleTransition(
        pastDueSub,
        new Date('2026-12-18T06:30:00.000Z'),
      );
      expect(toExpired.nextStatus).toBe(SubscriptionStatus.EXPIRED);
      expect(toExpired.notification?.type).toBe(
        NotificationType.SUBSCRIPTION_EXPIRED,
      );
    });
  });
});
