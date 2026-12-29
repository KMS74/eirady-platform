import {
  BillingInterval,
  GRACE_DAYS,
  NotificationType,
  PLAN_RANK,
  PLANS,
  PlanCode,
  SubscriptionStatus,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MIN_CHARGE_EGP = new Decimal('10.00');

export interface SubscriptionStateSnapshot {
  id?: string;
  plan: PlanCode;
  interval: BillingInterval | null;
  status: SubscriptionStatus;
  trialEndsAt: Date | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}

export interface CheckoutQuote {
  plan: PlanCode;
  interval: BillingInterval;
  listPrice: Decimal;
  creditApplied: Decimal;
  amountDue: Decimal;
  periodStart: Date;
  periodEnd: Date;
  isStackedRenewal: boolean;
  isProratedUpgrade: boolean;
}

export interface LifecycleNotificationDraft {
  type: NotificationType;
  dedupeKey: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}

export interface LifecycleTransitionDecision {
  nextStatus?: SubscriptionStatus;
  nextCancelAtPeriodEnd?: boolean;
  notification?: LifecycleNotificationDraft;
}

function daysInUtcMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function addUtcMonthsClamped(anchor: Date, monthsToAdd: number): Date {
  const year = anchor.getUTCFullYear();
  const month0 = anchor.getUTCMonth();
  const day = anchor.getUTCDate();

  const totalMonths = month0 + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth0 = ((totalMonths % 12) + 12) % 12;
  const maxDay = daysInUtcMonth(targetYear, targetMonth0 + 1);
  const clampedDay = Math.min(day, maxDay);

  return new Date(
    Date.UTC(
      targetYear,
      targetMonth0,
      clampedDay,
      anchor.getUTCHours(),
      anchor.getUTCMinutes(),
      anchor.getUTCSeconds(),
      anchor.getUTCMilliseconds(),
    ),
  );
}

export function addBillingInterval(
  start: Date,
  interval: BillingInterval,
): Date {
  return interval === BillingInterval.ANNUAL
    ? addUtcMonthsClamped(start, 12)
    : addUtcMonthsClamped(start, 1);
}

export function computeGraceEndsAt(
  currentPeriodEnd: Date | null,
): Date | null {
  if (!currentPeriodEnd) {
    return null;
  }
  return new Date(currentPeriodEnd.getTime() + GRACE_DAYS * MS_PER_DAY);
}

export function computeDaysRemaining(
  target: Date | null,
  now: Date,
): number | null {
  if (!target) {
    return null;
  }
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return 0;
  }
  return Math.ceil(diffMs / MS_PER_DAY);
}

/**
 * Pure deterministic effective plan resolver.
 * Evaluates wall-clock expiry in real time even before the daily worker runs.
 */
export function resolveEffectivePlan(
  sub: SubscriptionStateSnapshot | null | undefined,
  now: Date,
): PlanCode {
  if (!sub || sub.plan === PlanCode.FREE) {
    return PlanCode.FREE;
  }

  const nowMs = now.getTime();

  switch (sub.status) {
    case SubscriptionStatus.TRIALING: {
      if (sub.trialEndsAt && nowMs < sub.trialEndsAt.getTime()) {
        return sub.plan;
      }
      return PlanCode.FREE;
    }

    case SubscriptionStatus.ACTIVE: {
      if (!sub.currentPeriodEnd || nowMs < sub.currentPeriodEnd.getTime()) {
        return sub.plan;
      }
      if (!sub.cancelAtPeriodEnd) {
        const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
        if (graceEnd && nowMs < graceEnd.getTime()) {
          return sub.plan;
        }
      }
      return PlanCode.FREE;
    }

    case SubscriptionStatus.PAST_DUE: {
      const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
      if (graceEnd && nowMs < graceEnd.getTime()) {
        return sub.plan;
      }
      return PlanCode.FREE;
    }

    case SubscriptionStatus.CANCELED: {
      if (sub.currentPeriodEnd && nowMs < sub.currentPeriodEnd.getTime()) {
        return sub.plan;
      }
      return PlanCode.FREE;
    }

    case SubscriptionStatus.EXPIRED:
    default:
      return PlanCode.FREE;
  }
}

/**
 * Pure deterministic effective status resolver.
 * Reflects real-time wall-clock expiry in API responses even before the daily
 * lifecycle worker persists the status transition and sends notifications.
 */
export function resolveEffectiveStatus(
  sub: SubscriptionStateSnapshot | null | undefined,
  now: Date,
): SubscriptionStatus {
  if (!sub) {
    return SubscriptionStatus.EXPIRED;
  }

  const nowMs = now.getTime();

  switch (sub.status) {
    case SubscriptionStatus.TRIALING: {
      if (sub.trialEndsAt && nowMs < sub.trialEndsAt.getTime()) {
        return SubscriptionStatus.TRIALING;
      }
      return SubscriptionStatus.EXPIRED;
    }

    case SubscriptionStatus.ACTIVE: {
      if (!sub.currentPeriodEnd || nowMs < sub.currentPeriodEnd.getTime()) {
        return SubscriptionStatus.ACTIVE;
      }
      if (sub.cancelAtPeriodEnd) {
        return SubscriptionStatus.EXPIRED;
      }
      const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
      if (graceEnd && nowMs < graceEnd.getTime()) {
        return SubscriptionStatus.PAST_DUE;
      }
      return SubscriptionStatus.EXPIRED;
    }

    case SubscriptionStatus.PAST_DUE: {
      const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
      if (graceEnd && nowMs < graceEnd.getTime()) {
        return SubscriptionStatus.PAST_DUE;
      }
      return SubscriptionStatus.EXPIRED;
    }

    case SubscriptionStatus.CANCELED: {
      if (sub.currentPeriodEnd && nowMs < sub.currentPeriodEnd.getTime()) {
        return SubscriptionStatus.CANCELED;
      }
      return SubscriptionStatus.EXPIRED;
    }

    case SubscriptionStatus.EXPIRED:
    default:
      return SubscriptionStatus.EXPIRED;
  }
}

/**
 * Computes checkout pricing (including prorated upgrade credit or stacked renewal period).
 */
export function computeCheckoutQuote(
  sub: SubscriptionStateSnapshot | null | undefined,
  targetPlan: PlanCode,
  targetInterval: BillingInterval,
  now: Date,
): CheckoutQuote {
  if (targetPlan === PlanCode.FREE) {
    throw new Error('Cannot create a paid checkout session for the FREE plan');
  }

  const planDef = PLANS[targetPlan];
  const listPrice = new Decimal(planDef.priceEgp[targetInterval]).toDecimalPlaces(
    2,
  );

  const hasActivePaidPeriod =
    Boolean(sub) &&
    sub!.status !== SubscriptionStatus.TRIALING &&
    sub!.status !== SubscriptionStatus.EXPIRED &&
    sub!.plan !== PlanCode.FREE &&
    Boolean(sub!.currentPeriodEnd) &&
    sub!.currentPeriodEnd!.getTime() > now.getTime();

  if (hasActivePaidPeriod && sub) {
    const currentRank = PLAN_RANK[sub.plan];
    const targetRank = PLAN_RANK[targetPlan];

    if (targetRank < currentRank) {
      throw new Error(
        'Cannot purchase a lower tier while your current paid period is still active. Cancel auto-renewal and switch once your current period ends.',
      );
    }

    // Same tier while active -> stack new period seamlessly onto currentPeriodEnd
    if (targetRank === currentRank && sub.currentPeriodEnd) {
      const periodStart = sub.currentPeriodEnd;
      const periodEnd = addBillingInterval(periodStart, targetInterval);
      return {
        plan: targetPlan,
        interval: targetInterval,
        listPrice,
        creditApplied: new Decimal(0),
        amountDue: listPrice,
        periodStart,
        periodEnd,
        isStackedRenewal: true,
        isProratedUpgrade: false,
      };
    }

    // Higher tier while active -> prorate unused balance of current paid period
    if (
      targetRank > currentRank &&
      sub.currentPeriodStart &&
      sub.currentPeriodEnd
    ) {
      const totalMs =
        sub.currentPeriodEnd.getTime() - sub.currentPeriodStart.getTime();
      const remainingMs = Math.max(
        0,
        sub.currentPeriodEnd.getTime() - now.getTime(),
      );

      if (totalMs > 0 && remainingMs > 0) {
        const currentPrice = new Decimal(
          PLANS[sub.plan].priceEgp[sub.interval ?? BillingInterval.MONTHLY],
        );
        const rawCredit = currentPrice
          .mul(remainingMs)
          .div(totalMs)
          .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        const maxAllowedCredit = Decimal.max(
          new Decimal(0),
          listPrice.minus(MIN_CHARGE_EGP),
        );
        const creditApplied = Decimal.min(rawCredit, maxAllowedCredit);
        const amountDue = listPrice.minus(creditApplied).toDecimalPlaces(2);

        return {
          plan: targetPlan,
          interval: targetInterval,
          listPrice,
          creditApplied,
          amountDue,
          periodStart: now,
          periodEnd: addBillingInterval(now, targetInterval),
          isStackedRenewal: false,
          isProratedUpgrade: creditApplied.gt(0),
        };
      }
    }
  }

  return {
    plan: targetPlan,
    interval: targetInterval,
    listPrice,
    creditApplied: new Decimal(0),
    amountDue: listPrice,
    periodStart: now,
    periodEnd: addBillingInterval(now, targetInterval),
    isStackedRenewal: false,
    isProratedUpgrade: false,
  };
}

/**
 * Computes the new subscription period upon confirmed payment settlement at `paidAt`.
 * Re-evaluates stacking against the live subscription state at webhook settlement time.
 */
export function computeSettledPeriod(
  sub: SubscriptionStateSnapshot | null | undefined,
  paidPlan: PlanCode,
  paidInterval: BillingInterval,
  paidAt: Date,
): { periodStart: Date; periodEnd: Date } {
  const canStack =
    Boolean(sub) &&
    sub!.status !== SubscriptionStatus.TRIALING &&
    sub!.status !== SubscriptionStatus.EXPIRED &&
    sub!.plan === paidPlan &&
    Boolean(sub!.currentPeriodEnd) &&
    sub!.currentPeriodEnd!.getTime() > paidAt.getTime();

  const periodStart = canStack ? sub!.currentPeriodEnd! : paidAt;
  const periodEnd = addBillingInterval(periodStart, paidInterval);
  return { periodStart, periodEnd };
}

const PLAN_LABELS: Record<PlanCode, { ar: string; en: string }> = {
  FREE: { ar: 'المجانية', en: 'Free' },
  STARTER: { ar: 'الأساسية (Starter)', en: 'Starter' },
  PRO: { ar: 'الاحترافية (Pro)', en: 'Pro' },
  BUSINESS: { ar: 'الأعمال (Business)', en: 'Business' },
};

/**
 * Evaluates daily lifecycle transitions and reminder notifications idempotently.
 */
export function evaluateDailyLifecycleTransition(
  sub: SubscriptionStateSnapshot,
  now: Date,
): LifecycleTransitionDecision {
  const nowMs = now.getTime();
  const planLabel = PLAN_LABELS[sub.plan];

  if (sub.status === SubscriptionStatus.TRIALING) {
    if (sub.trialEndsAt && nowMs >= sub.trialEndsAt.getTime()) {
      const endIso = sub.trialEndsAt.toISOString().slice(0, 10);
      return {
        nextStatus: SubscriptionStatus.EXPIRED,
        notification: {
          type: NotificationType.SUBSCRIPTION_TRIAL_EXPIRED,
          dedupeKey: `trial-expired:${endIso}`,
          titleAr: 'انتهت الفترة التجريبية للباقة الاحترافية',
          titleEn: 'Your Pro trial has ended',
          bodyAr:
            'تم تحويل حسابك إلى الباقة المجانية مع الحفاظ الكامل على بياناتك وسجلاتك المالية. قم بالترقية لاستعادة كامل المزايا وحدود الوحدات الأعلى.',
          bodyEn:
            'Your account moved to the Free plan with all financial records preserved. Upgrade anytime to unlock higher unit limits and exports.',
        },
      };
    }

    const daysLeft = computeDaysRemaining(sub.trialEndsAt, now);
    if (daysLeft === 3 || daysLeft === 1) {
      const endIso = sub.trialEndsAt!.toISOString().slice(0, 10);
      return {
        notification: {
          type: NotificationType.SUBSCRIPTION_TRIAL_ENDING,
          dedupeKey: `trial-ending-${daysLeft}d:${endIso}`,
          titleAr:
            daysLeft === 1
              ? 'ينتهي اشتراكك التجريبي غداً'
              : `متبقي ${daysLeft} أيام على انتهاء الفترة التجريبية`,
          titleEn:
            daysLeft === 1
              ? 'Your Pro trial ends tomorrow'
              : `${daysLeft} days left in your Pro trial`,
          bodyAr:
            'اختر الباقة المناسبة لمحفظتك العقارية للاستمرار في التصدير إلى Excel وإضافة الوحدات دون توقف.',
          bodyEn:
            'Choose a plan that fits your portfolio to keep Excel exports and higher unit limits active.',
        },
      };
    }

    return {};
  }

  if (sub.status === SubscriptionStatus.ACTIVE) {
    if (sub.currentPeriodEnd && nowMs >= sub.currentPeriodEnd.getTime()) {
      const endIso = sub.currentPeriodEnd.toISOString().slice(0, 10);

      if (sub.cancelAtPeriodEnd) {
        return {
          nextStatus: SubscriptionStatus.EXPIRED,
          nextCancelAtPeriodEnd: false,
          notification: {
            type: NotificationType.SUBSCRIPTION_EXPIRED,
            dedupeKey: `sub-canceled-expired:${endIso}`,
            titleAr: `انتهت فترة باقة ${planLabel.ar}`,
            titleEn: `Your ${planLabel.en} subscription has ended`,
            bodyAr:
              'انتهت الفترة المدفوعة وعاد الحساب إلى الباقة المجانية مع بقاء كافة سجلاتك المالية محفوظة.',
            bodyEn:
              'Your paid billing period ended and your account is now on the Free plan with all data preserved.',
          },
        };
      }

      const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
      if (graceEnd && nowMs >= graceEnd.getTime()) {
        return {
          nextStatus: SubscriptionStatus.EXPIRED,
          notification: {
            type: NotificationType.SUBSCRIPTION_EXPIRED,
            dedupeKey: `sub-grace-expired:${endIso}`,
            titleAr: `انتهى اشتراك باقة ${planLabel.ar}`,
            titleEn: `Your ${planLabel.en} subscription expired`,
            bodyAr:
              'انتهت مهلة التجديد وتم تحويل الحساب إلى الباقة المجانية. يمكنك التجديد في أي وقت بضغطة زر.',
            bodyEn:
              'Your renewal grace period ended and your account moved to the Free plan. Renew anytime in Billing settings.',
          },
        };
      }

      return {
        nextStatus: SubscriptionStatus.PAST_DUE,
        notification: {
          type: NotificationType.SUBSCRIPTION_PAST_DUE,
          dedupeKey: `sub-past-due:${endIso}`,
          titleAr: `حان موعد تجديد باقة ${planLabel.ar} (مهلة ${GRACE_DAYS} أيام)`,
          titleEn: `${planLabel.en} renewal due (${GRACE_DAYS}-day grace period)`,
          bodyAr: `انتهت الفترة الحالية ولديك مهلة ${GRACE_DAYS} أيام للتجديد قبل الانتقال إلى حدود الباقة المجانية.`,
          bodyEn: `Your billing period ended. Renew within ${GRACE_DAYS} days to keep your ${planLabel.en} features active.`,
        },
      };
    }

    if (sub.currentPeriodEnd && !sub.cancelAtPeriodEnd) {
      const daysLeft = computeDaysRemaining(sub.currentPeriodEnd, now);
      if (daysLeft === 7 || daysLeft === 3 || daysLeft === 1) {
        const endIso = sub.currentPeriodEnd.toISOString().slice(0, 10);
        return {
          notification: {
            type: NotificationType.SUBSCRIPTION_RENEWAL_DUE,
            dedupeKey: `sub-renewal-${daysLeft}d:${endIso}`,
            titleAr:
              daysLeft === 1
                ? `تذكير: تجديد باقة ${planLabel.ar} مستحق غداً`
                : `تذكير: متبقي ${daysLeft} أيام على تجديد باقة ${planLabel.ar}`,
            titleEn:
              daysLeft === 1
                ? `Reminder: ${planLabel.en} plan renews tomorrow`
                : `Reminder: ${daysLeft} days until ${planLabel.en} renewal`,
            bodyAr:
              'يمكنك تجديد اشتراكك مبكراً من إعدادات الفوترة وستُضاف المدة الجديدة كاملة فوق فترتك الحالية دون خسارة أي يوم.',
            bodyEn:
              'Renew early in Billing settings — your new period stacks onto your current expiry date with zero lost days.',
          },
        };
      }
    }

    return {};
  }

  if (sub.status === SubscriptionStatus.CANCELED) {
    if (sub.currentPeriodEnd && nowMs >= sub.currentPeriodEnd.getTime()) {
      const endIso = sub.currentPeriodEnd.toISOString().slice(0, 10);
      return {
        nextStatus: SubscriptionStatus.EXPIRED,
        nextCancelAtPeriodEnd: false,
        notification: {
          type: NotificationType.SUBSCRIPTION_EXPIRED,
          dedupeKey: `sub-canceled-expired:${endIso}`,
          titleAr: `انتهت فترة باقة ${planLabel.ar}`,
          titleEn: `Your ${planLabel.en} subscription has ended`,
          bodyAr:
            'انتهت الفترة المدفوعة وعاد الحساب إلى الباقة المجانية مع بقاء كافة سجلاتك المالية محفوظة.',
          bodyEn:
            'Your paid billing period ended and your account is now on the Free plan with all data preserved.',
        },
      };
    }
    return {};
  }

  if (sub.status === SubscriptionStatus.PAST_DUE) {
    const graceEnd = computeGraceEndsAt(sub.currentPeriodEnd);
    if (!graceEnd || nowMs >= graceEnd.getTime()) {
      const endIso = sub.currentPeriodEnd
        ? sub.currentPeriodEnd.toISOString().slice(0, 10)
        : now.toISOString().slice(0, 10);
      return {
        nextStatus: SubscriptionStatus.EXPIRED,
        notification: {
          type: NotificationType.SUBSCRIPTION_EXPIRED,
          dedupeKey: `sub-grace-expired:${endIso}`,
          titleAr: `انتهى اشتراك باقة ${planLabel.ar}`,
          titleEn: `Your ${planLabel.en} subscription expired`,
          bodyAr:
            'انتهت مهلة التجديد وتم تحويل الحساب إلى الباقة المجانية. يمكنك التجديد في أي وقت من إعدادات الفوترة.',
          bodyEn:
            'Your renewal grace period ended and your account moved to the Free plan. Renew anytime in Billing settings.',
        },
      };
    }
  }

  return {};
}
