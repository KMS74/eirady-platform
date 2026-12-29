import {
  DEFAULT_ESCALATION_INTERVAL_MONTHS,
  RentScheduleStatus,
  applyEscalationPiasters,
  formatPiastersToMoney,
  parseMoneyToPiasters,
  type RentEscalationType,
  type RentRoundingMode,
  type RentScheduleStatus as RentScheduleStatusType,
  type SharedRentEscalationRule,
} from '@pms/shared';
import { Decimal } from 'decimal.js';
import {
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from '../../../common/utils/date.utils.js';
import { ZERO_DECIMAL } from '../../../common/utils/decimal.utils.js';

export interface RentAmendmentWindow {
  effectiveFromPeriodStartIso: string;
  newRent: Decimal | string;
}

export interface RentEscalationRule {
  type: RentEscalationType;
  value: Decimal | string | number | null;
  intervalMonths: number;
  rounding: RentRoundingMode;
}

export interface GenerateMonthlySchedulesInput {
  startDateIso: string;
  endDateIso: string;
  dueDay: number;
  baseMonthlyRent: Decimal | string;
  escalation?: RentEscalationRule | null;
  amendments?: readonly RentAmendmentWindow[];
}

export interface MonthlyScheduleSpec {
  periodStart: Date;
  periodStartIso: string;
  periodEnd: Date;
  periodEndIso: string;
  dueDate: Date;
  dueDateIso: string;
  amountDue: Decimal;
}

export function daysInUtcMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function addMonthsAnchoredUtc(
  anchorYear: number,
  anchorMonth1Based: number,
  anchorDay: number,
  monthsToAdd: number,
): Date {
  const zeroBasedTotal = anchorMonth1Based - 1 + monthsToAdd;
  const targetYear = anchorYear + Math.floor(zeroBasedTotal / 12);
  const targetMonth1Based = (zeroBasedTotal % 12) + 1;
  const clampedDay = Math.min(
    anchorDay,
    daysInUtcMonth(targetYear, targetMonth1Based),
  );
  return new Date(Date.UTC(targetYear, targetMonth1Based - 1, clampedDay));
}

/**
 * Generates deterministic monthly rental schedule periods from `startDateIso` through `endDateIso`
 * with safe month-end clamping for `dueDay` (1..31) and optional effective-date rent amendments.
 */
export function buildMonthlyScheduleSpecs(
  input: GenerateMonthlySchedulesInput,
): MonthlyScheduleSpec[] {
  if (input.dueDay < 1 || input.dueDay > 31 || !Number.isInteger(input.dueDay)) {
    throw new Error(`Invalid dueDay: ${input.dueDay}. Expected integer 1..31`);
  }

  const leaseStart = parseIsoDateToUtcMidnight(input.startDateIso);
  const leaseEnd = parseIsoDateToUtcMidnight(input.endDateIso);
  if (leaseEnd.getTime() < leaseStart.getTime()) {
    throw new Error('Lease endDate cannot precede startDate');
  }

  const anchorYear = leaseStart.getUTCFullYear();
  const anchorMonth1Based = leaseStart.getUTCMonth() + 1;
  const anchorDay = leaseStart.getUTCDate();

  const sortedAmendments = [...(input.amendments ?? [])].sort((a, b) =>
    a.effectiveFromPeriodStartIso.localeCompare(b.effectiveFromPeriodStartIso),
  );

  const normalizedRule: SharedRentEscalationRule | null = input.escalation
    ? {
        type: input.escalation.type,
        value:
          input.escalation.value === null ||
          input.escalation.value === undefined
            ? null
            : input.escalation.value instanceof Decimal
              ? input.escalation.value.toFixed(2)
              : input.escalation.value,
        intervalMonths:
          Number.isInteger(input.escalation.intervalMonths) &&
          input.escalation.intervalMonths >= 1
            ? input.escalation.intervalMonths
            : DEFAULT_ESCALATION_INTERVAL_MONTHS,
        rounding: input.escalation.rounding,
      }
    : null;
  const intervalMonths =
    normalizedRule?.intervalMonths ?? DEFAULT_ESCALATION_INTERVAL_MONTHS;

  let activeBasePiasters = parseMoneyToPiasters(
    input.baseMonthlyRent instanceof Decimal
      ? input.baseMonthlyRent.toFixed(2)
      : input.baseMonthlyRent,
  );
  let activeBaseStep = 0;
  let nextAmendmentIdx = 0;

  const specs: MonthlyScheduleSpec[] = [];

  for (let k = 0; k < 600; k += 1) {
    const periodStart = addMonthsAnchoredUtc(
      anchorYear,
      anchorMonth1Based,
      anchorDay,
      k,
    );
    if (periodStart.getTime() > leaseEnd.getTime()) {
      break;
    }

    const nextPeriodStart = addMonthsAnchoredUtc(
      anchorYear,
      anchorMonth1Based,
      anchorDay,
      k + 1,
    );
    const naturalEnd = new Date(
      nextPeriodStart.getTime() - 24 * 60 * 60 * 1000,
    );
    const periodEnd =
      naturalEnd.getTime() <= leaseEnd.getTime() ? naturalEnd : leaseEnd;

    const pYear = periodStart.getUTCFullYear();
    const pMonth = periodStart.getUTCMonth() + 1;
    const candidateStartMonth = new Date(
      Date.UTC(
        pYear,
        pMonth - 1,
        Math.min(input.dueDay, daysInUtcMonth(pYear, pMonth)),
      ),
    );

    let dueDate: Date;
    if (candidateStartMonth.getTime() >= periodStart.getTime()) {
      dueDate =
        candidateStartMonth.getTime() <= periodEnd.getTime()
          ? candidateStartMonth
          : periodEnd;
    } else {
      const eYear = periodEnd.getUTCFullYear();
      const eMonth = periodEnd.getUTCMonth() + 1;
      const candidateEndMonth = new Date(
        Date.UTC(
          eYear,
          eMonth - 1,
          Math.min(input.dueDay, daysInUtcMonth(eYear, eMonth)),
        ),
      );
      dueDate =
        candidateEndMonth.getTime() >= periodStart.getTime() &&
        candidateEndMonth.getTime() <= periodEnd.getTime()
          ? candidateEndMonth
          : periodStart;
    }

    const periodStartIso = toIsoDateString(periodStart);
    const currentStep = Math.floor(k / intervalMonths);

    while (
      nextAmendmentIdx < sortedAmendments.length &&
      sortedAmendments[nextAmendmentIdx]!.effectiveFromPeriodStartIso <=
        periodStartIso
    ) {
      const amendmentRent = sortedAmendments[nextAmendmentIdx]!.newRent;
      activeBasePiasters = parseMoneyToPiasters(
        amendmentRent instanceof Decimal
          ? amendmentRent.toFixed(2)
          : amendmentRent,
      );
      activeBaseStep = currentStep;
      nextAmendmentIdx += 1;
    }

    const stepsSinceBase = Math.max(0, currentStep - activeBaseStep);
    const resolvedPiasters = applyEscalationPiasters(
      activeBasePiasters,
      stepsSinceBase,
      normalizedRule,
    );
    const resolvedRent = new Decimal(formatPiastersToMoney(resolvedPiasters));

    specs.push({
      periodStart,
      periodStartIso,
      periodEnd,
      periodEndIso: toIsoDateString(periodEnd),
      dueDate,
      dueDateIso: toIsoDateString(dueDate),
      amountDue: resolvedRent,
    });
  }

  return specs;
}

export interface DeriveScheduleFinancialStateInput {
  amountDue: Decimal | { toFixed: (dp: number) => string } | string;
  validAllocatedAmount: Decimal | { toFixed: (dp: number) => string } | string;
  dueDateIso: string;
  todayIso: string;
  isVoided: boolean;
}

export interface DerivedScheduleFinancialState {
  status: RentScheduleStatusType;
  allocatedAmount: string;
  outstandingAmount: string;
  isOverdueRemainder: boolean;
}

/**
 * Pure financial status derivation for a RentSchedule using exact Decimal arithmetic.
 */
export function deriveRentScheduleFinancialState(
  input: DeriveScheduleFinancialStateInput,
): DerivedScheduleFinancialState {
  if (input.isVoided) {
    return {
      status: RentScheduleStatus.VOIDED,
      allocatedAmount: '0.00',
      outstandingAmount: '0.00',
      isOverdueRemainder: false,
    };
  }

  const due = new Decimal(
    typeof input.amountDue === 'string'
      ? input.amountDue
      : input.amountDue.toFixed(2),
  );
  const allocated = new Decimal(
    typeof input.validAllocatedAmount === 'string'
      ? input.validAllocatedAmount
      : input.validAllocatedAmount.toFixed(2),
  );
  const outstanding = Decimal.max(ZERO_DECIMAL, due.minus(allocated));

  if (outstanding.isZero()) {
    return {
      status: RentScheduleStatus.PAID,
      allocatedAmount: allocated.toFixed(2),
      outstandingAmount: '0.00',
      isOverdueRemainder: false,
    };
  }

  if (allocated.gt(ZERO_DECIMAL)) {
    return {
      status: RentScheduleStatus.PARTIALLY_PAID,
      allocatedAmount: allocated.toFixed(2),
      outstandingAmount: outstanding.toFixed(2),
      isOverdueRemainder: input.dueDateIso < input.todayIso,
    };
  }

  if (input.dueDateIso < input.todayIso) {
    return {
      status: RentScheduleStatus.OVERDUE,
      allocatedAmount: '0.00',
      outstandingAmount: outstanding.toFixed(2),
      isOverdueRemainder: false,
    };
  }

  if (input.dueDateIso === input.todayIso) {
    return {
      status: RentScheduleStatus.DUE,
      allocatedAmount: '0.00',
      outstandingAmount: outstanding.toFixed(2),
      isOverdueRemainder: false,
    };
  }

  return {
    status: RentScheduleStatus.UPCOMING,
    allocatedAmount: '0.00',
    outstandingAmount: outstanding.toFixed(2),
    isOverdueRemainder: false,
  };
}
