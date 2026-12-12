import {
  NotificationType,
  type NotificationType as NotificationTypeValue,
} from '@pms/shared';
import Decimal from 'decimal.js';
import { ZERO_DECIMAL, toMoneyString } from '../../../common/utils/decimal.utils';
import { diffCalendarDays } from '../../reports/domain/financial-reporting-engine';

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

export interface GeneratedNotificationDraft {
  type: NotificationTypeValue;
  entityType: 'RENT_SCHEDULE';
  entityId: string;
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
