import {
  NotificationType,
  RentEscalationType,
  computeEscalationTimeline,
  type NotificationType as NotificationTypeValue,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';
import { ZERO_DECIMAL, toMoneyString } from '@/common/utils/decimal.utils.js';
import { diffCalendarDays } from '@/modules/reports/domain/financial-reporting-engine.js';

export interface ScheduleAlertCandidate {
  scheduleId: string;
  leaseId: string;
  tenantName: string;
  propertyName: string;
  unitNumber: string;
  dueDateIso: string;
  amountDue: Decimal | string;
  validAllocated: Decimal | string;
  isVoided: boolean;
}

export interface LeaseEscalationAlertCandidate {
  leaseId: string;
  tenantName: string;
  propertyName: string;
  unitNumber: string;
  startDateIso: string;
  endDateIso: string;
  baseMonthlyRent: Decimal | string;
  escalationType: RentEscalationTypeValue;
  escalationValue: Decimal | string | null;
  escalationIntervalMonths: number;
  escalationRounding: RentRoundingModeValue;
  amendments?: readonly {
    effectiveFromPeriodStartIso: string;
    newRent: Decimal | string;
  }[];
}

export interface GeneratedNotificationDraft {
  type: NotificationTypeValue;
  entityType: 'RENT_SCHEDULE' | 'LEASE';
  entityId: string;
  /** Optional disambiguation token (e.g. effective date) for per-step deduplication */
  dedupeToken?: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}

function asDecimal(val: Decimal | string): Decimal {
  return val instanceof Decimal ? val : new Decimal(val);
}

/**
 * Deterministically evaluates rent schedules as of `todayIso` (YYYY-MM-DD in Africa/Cairo)
 * and builds bilingual notification drafts for upcoming (<= dueSoonDays), due-today, and overdue schedules.
 */
export function buildScheduleNotificationDrafts(
  schedules: readonly ScheduleAlertCandidate[],
  todayIso: string,
  dueSoonDays = 3,
): GeneratedNotificationDraft[] {
  const drafts: GeneratedNotificationDraft[] = [];

  for (const s of schedules) {
    if (s.isVoided) {
      continue;
    }

    const amountDue = asDecimal(s.amountDue);
    const allocated = asDecimal(s.validAllocated);
    const remaining = Decimal.max(ZERO_DECIMAL, amountDue.minus(allocated));

    if (remaining.lte(ZERO_DECIMAL)) {
      continue;
    }

    const remainingText = toMoneyString(remaining);
    const daysPastDue = diffCalendarDays(s.dueDateIso, todayIso);

    if (daysPastDue > 0) {
      drafts.push({
        type: NotificationType.RENT_OVERDUE,
        entityType: 'RENT_SCHEDULE',
        entityId: s.scheduleId,
        titleAr: `قسط إيجار متأخر — ${s.unitNumber}`,
        titleEn: `Overdue Rent — ${s.unitNumber}`,
        bodyAr: `المستأجر ${s.tenantName} (${s.propertyName} - ${s.unitNumber}) لديه مبلغ متأخر ${remainingText} ج.م منذ ${s.dueDateIso} (${daysPastDue} يوم).`,
        bodyEn: `${s.tenantName} (${s.propertyName} - ${s.unitNumber}) has ${remainingText} EGP overdue since ${s.dueDateIso} (${daysPastDue}d overdue).`,
      });
    } else if (daysPastDue === 0) {
      drafts.push({
        type: NotificationType.RENT_DUE_TODAY,
        entityType: 'RENT_SCHEDULE',
        entityId: s.scheduleId,
        titleAr: `قسط إيجار مستحق اليوم — ${s.unitNumber}`,
        titleEn: `Rent Due Today — ${s.unitNumber}`,
        bodyAr: `يستحق اليوم (${s.dueDateIso}) مبلغ ${remainingText} ج.م على المستأجر ${s.tenantName} (${s.propertyName} - ${s.unitNumber}).`,
        bodyEn: `${remainingText} EGP is due today (${s.dueDateIso}) from ${s.tenantName} (${s.propertyName} - ${s.unitNumber}).`,
      });
    } else {
      const daysUntilDue = -daysPastDue;
      if (daysUntilDue <= dueSoonDays) {
        drafts.push({
          type: NotificationType.RENT_DUE_SOON,
          entityType: 'RENT_SCHEDULE',
          entityId: s.scheduleId,
          titleAr: `تذكير باستحقاق قريب — ${s.unitNumber}`,
          titleEn: `Upcoming Rent Due — ${s.unitNumber}`,
          bodyAr: `يستحق خلال ${daysUntilDue} يوم (${s.dueDateIso}) مبلغ ${remainingText} ج.م على المستأجر ${s.tenantName} (${s.propertyName} - ${s.unitNumber}).`,
          bodyEn: `${remainingText} EGP is due in ${daysUntilDue} day(s) (${s.dueDateIso}) from ${s.tenantName} (${s.propertyName} - ${s.unitNumber}).`,
        });
      }
    }
  }

  return drafts;
}

/**
 * Deterministically evaluates active leases with automatic rent escalation as of `todayIso`
 * and builds bilingual reminder drafts for escalation steps occurring within `leadDays` (default 30d).
 */
export function buildEscalationNotificationDrafts(
  leases: readonly LeaseEscalationAlertCandidate[],
  todayIso: string,
  leadDays = 30,
): GeneratedNotificationDraft[] {
  const drafts: GeneratedNotificationDraft[] = [];

  for (const lease of leases) {
    if (
      lease.escalationType === RentEscalationType.NONE ||
      lease.escalationValue === null
    ) {
      continue;
    }

    const timeline = computeEscalationTimeline({
      startDateIso: lease.startDateIso,
      endDateIso: lease.endDateIso,
      baseMonthlyRent:
        lease.baseMonthlyRent instanceof Decimal
          ? lease.baseMonthlyRent.toFixed(2)
          : lease.baseMonthlyRent,
      escalation: {
        type: lease.escalationType,
        value:
          lease.escalationValue instanceof Decimal
            ? lease.escalationValue.toFixed(2)
            : lease.escalationValue,
        intervalMonths: lease.escalationIntervalMonths,
        rounding: lease.escalationRounding,
      },
      amendments: (lease.amendments ?? []).map((a) => ({
        effectiveFromPeriodStartIso: a.effectiveFromPeriodStartIso,
        newRent:
          a.newRent instanceof Decimal ? a.newRent.toFixed(2) : a.newRent,
      })),
      todayIso,
    });

    for (const step of timeline.steps) {
      if (
        step.source !== 'ESCALATION' ||
        step.previousRent === null ||
        step.monthlyRent === step.previousRent
      ) {
        continue;
      }

      const daysUntil = diffCalendarDays(todayIso, step.effectiveFrom);
      if (daysUntil < 0 || daysUntil > leadDays) {
        continue;
      }

      drafts.push({
        type: NotificationType.RENT_ESCALATION_UPCOMING,
        entityType: 'LEASE',
        entityId: lease.leaseId,
        dedupeToken: step.effectiveFrom,
        titleAr: `زيادة إيجار قادمة — ${lease.unitNumber}`,
        titleEn: `Upcoming Rent Increase — ${lease.unitNumber}`,
        bodyAr: `سيرتفع الإيجار الشهري للمستأجر ${lease.tenantName} (${lease.propertyName} - ${lease.unitNumber}) من ${step.previousRent} ج.م إلى ${step.monthlyRent} ج.م بداية من ${step.effectiveFrom}.`,
        bodyEn: `Monthly rent for ${lease.tenantName} (${lease.propertyName} - ${lease.unitNumber}) will increase from ${step.previousRent} EGP to ${step.monthlyRent} EGP effective ${step.effectiveFrom}.`,
      });
    }
  }

  return drafts;
}
