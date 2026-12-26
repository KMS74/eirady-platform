import { RentEscalationType, RentRoundingMode } from './enums';
import type {
  LeaseEscalationSummaryDto,
  RentEscalationStepDto,
} from './types';

export interface SharedRentEscalationRule {
  type: RentEscalationType;
  value: string | number | null;
  intervalMonths: number;
  rounding: RentRoundingMode;
}

export interface SharedRentAmendmentPoint {
  effectiveFromPeriodStartIso: string;
  newRent: string | number;
}

export interface ComputeEscalationTimelineInput {
  startDateIso: string;
  endDateIso: string;
  baseMonthlyRent: string | number;
  escalation?: SharedRentEscalationRule | null;
  amendments?: readonly SharedRentAmendmentPoint[];
  todayIso?: string;
}

export const DEFAULT_ESCALATION_INTERVAL_MONTHS = 12;
export const MAX_LEASE_SCHEDULE_MONTHS = 600;

/**
 * Parses a decimal string or number (e.g. "12500.50", 10.25) into exact integer
 * piasters (1/100th units) using HALF_UP rounding.
 */
export function parseMoneyToPiasters(value: string | number): bigint {
  const raw = (typeof value === 'number' ? value.toFixed(6) : value).trim();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) {
    throw new Error(`Invalid decimal money/rate value: "${value}"`);
  }
  const sign = match[1] === '-' ? -1n : 1n;
  const intPart = BigInt(match[2]!);
  const fracRaw = match[3] ?? '';
  const fracPadded = (fracRaw + '000').slice(0, 3);
  const twoDigits = BigInt(fracPadded.slice(0, 2));
  const thirdDigit = Number(fracPadded[2]);
  const roundCarry = thirdDigit >= 5 ? 1n : 0n;
  const magnitude = intPart * 100n + twoDigits + roundCarry;
  return sign * magnitude;
}

/**
 * Formats integer piasters into a fixed 2-decimal money string (e.g. "11000.00").
 */
export function formatPiastersToMoney(piasters: bigint): string {
  const isNeg = piasters < 0n;
  const abs = isNeg ? -piasters : piasters;
  const intPart = abs / 100n;
  const fracPart = (abs % 100n).toString().padStart(2, '0');
  return `${isNeg ? '-' : ''}${intPart.toString()}.${fracPart}`;
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error('Denominator must be positive');
  }
  if (numerator >= 0n) {
    return (numerator + denominator / 2n) / denominator;
  }
  return -((-numerator + denominator / 2n) / denominator);
}

/**
 * Rounds an integer-piaster amount according to RentRoundingMode using HALF_UP.
 */
export function roundPiasters(
  piasters: bigint,
  mode: RentRoundingMode,
): bigint {
  switch (mode) {
    case RentRoundingMode.NEAREST_1:
      return divRoundHalfUp(piasters, 100n) * 100n;
    case RentRoundingMode.NEAREST_5:
      return divRoundHalfUp(piasters, 500n) * 500n;
    case RentRoundingMode.NEAREST_10:
      return divRoundHalfUp(piasters, 1000n) * 1000n;
    case RentRoundingMode.NONE:
    default:
      return piasters;
  }
}

/**
 * Applies `steps` consecutive escalation steps to `basePiasters` using iterative
 * step-by-step compounding (each step applies to the previous step's rounded rent).
 */
export function applyEscalationPiasters(
  basePiasters: bigint,
  steps: number,
  rule?: SharedRentEscalationRule | null,
): bigint {
  if (
    !rule ||
    rule.type === RentEscalationType.NONE ||
    rule.value === null ||
    rule.value === undefined ||
    steps <= 0
  ) {
    return basePiasters;
  }

  const parsedValue = parseMoneyToPiasters(rule.value);
  if (parsedValue <= 0n) {
    return basePiasters;
  }

  let current = basePiasters;
  for (let i = 0; i < steps; i += 1) {
    if (rule.type === RentEscalationType.PERCENT) {
      // parsedValue is percent * 100 (basis points), so 10.00% -> 1000n out of 10000n
      const nextRaw = divRoundHalfUp(current * (10000n + parsedValue), 10000n);
      current = roundPiasters(nextRaw, rule.rounding);
    } else if (rule.type === RentEscalationType.FIXED_AMOUNT) {
      current = roundPiasters(current + parsedValue, rule.rounding);
    }
  }

  return current;
}

/**
 * Convenience string wrapper over `applyEscalationPiasters`.
 */
export function applyEscalationMoney(
  baseMoney: string | number,
  steps: number,
  rule?: SharedRentEscalationRule | null,
): string {
  return formatPiastersToMoney(
    applyEscalationPiasters(parseMoneyToPiasters(baseMoney), steps, rule),
  );
}

function daysInUtcMonthShared(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function addMonthsAnchoredUtcShared(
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
    daysInUtcMonthShared(targetYear, targetMonth1Based),
  );
  return new Date(Date.UTC(targetYear, targetMonth1Based - 1, clampedDay));
}

function parseIsoDateStrict(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() + 1 !== mo ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function formatUtcDateIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Computes the complete step-by-step rent timeline across a lease term,
 * combining the base monthly rent, automatic escalation rules, and any manual
 * rent amendments (which rebase subsequent escalation steps).
 *
 * Shared between API (notifications, lease detail DTO) and Web (live form preview).
 */
export function computeEscalationTimeline(
  input: ComputeEscalationTimelineInput,
): LeaseEscalationSummaryDto {
  const leaseStart = parseIsoDateStrict(input.startDateIso);
  const leaseEnd = parseIsoDateStrict(input.endDateIso);

  const fallbackRent = formatPiastersToMoney(
    parseMoneyToPiasters(input.baseMonthlyRent),
  );

  if (!leaseStart || !leaseEnd || leaseEnd.getTime() < leaseStart.getTime()) {
    return {
      currentRent: fallbackRent,
      nextIncreaseDate: null,
      nextRent: null,
      steps: [],
    };
  }

  const rule = input.escalation ?? null;
  const intervalMonths =
    rule && Number.isInteger(rule.intervalMonths) && rule.intervalMonths >= 1
      ? rule.intervalMonths
      : DEFAULT_ESCALATION_INTERVAL_MONTHS;

  const anchorYear = leaseStart.getUTCFullYear();
  const anchorMonth1Based = leaseStart.getUTCMonth() + 1;
  const anchorDay = leaseStart.getUTCDate();

  const sortedAmendments = [...(input.amendments ?? [])].sort((a, b) =>
    a.effectiveFromPeriodStartIso.localeCompare(b.effectiveFromPeriodStartIso),
  );

  let activeBase = parseMoneyToPiasters(input.baseMonthlyRent);
  let activeBaseStep = 0;
  let nextAmendmentIdx = 0;

  const steps: RentEscalationStepDto[] = [];

  for (let k = 0; k < MAX_LEASE_SCHEDULE_MONTHS; k += 1) {
    const periodStart = addMonthsAnchoredUtcShared(
      anchorYear,
      anchorMonth1Based,
      anchorDay,
      k,
    );
    if (periodStart.getTime() > leaseEnd.getTime()) {
      break;
    }

    const nextPeriodStart = addMonthsAnchoredUtcShared(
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

    const periodStartIso = formatUtcDateIso(periodStart);
    const periodEndIso = formatUtcDateIso(periodEnd);
    const currentStep = Math.floor(k / intervalMonths);

    let amendmentAppliedHere = false;
    while (
      nextAmendmentIdx < sortedAmendments.length &&
      sortedAmendments[nextAmendmentIdx]!.effectiveFromPeriodStartIso <=
        periodStartIso
    ) {
      activeBase = parseMoneyToPiasters(
        sortedAmendments[nextAmendmentIdx]!.newRent,
      );
      activeBaseStep = currentStep;
      nextAmendmentIdx += 1;
      amendmentAppliedHere = true;
    }

    const stepsSinceBase = Math.max(0, currentStep - activeBaseStep);
    const resolvedPiasters = applyEscalationPiasters(
      activeBase,
      stepsSinceBase,
      rule,
    );
    const resolvedMoney = formatPiastersToMoney(resolvedPiasters);

    const lastStep = steps[steps.length - 1];
    if (!lastStep) {
      steps.push({
        stepIndex: 0,
        effectiveFrom: periodStartIso,
        periodEnd: periodEndIso,
        monthlyRent: resolvedMoney,
        previousRent: null,
        source: amendmentAppliedHere ? 'AMENDMENT' : 'BASE',
      });
    } else if (
      resolvedMoney !== lastStep.monthlyRent ||
      amendmentAppliedHere
    ) {
      steps.push({
        stepIndex: steps.length,
        effectiveFrom: periodStartIso,
        periodEnd: periodEndIso,
        monthlyRent: resolvedMoney,
        previousRent: lastStep.monthlyRent,
        source: amendmentAppliedHere ? 'AMENDMENT' : 'ESCALATION',
      });
    } else {
      lastStep.periodEnd = periodEndIso;
    }
  }

  const todayIso = input.todayIso ?? input.startDateIso;
  let currentRent = steps[0]?.monthlyRent ?? fallbackRent;
  for (const step of steps) {
    if (step.effectiveFrom <= todayIso) {
      currentRent = step.monthlyRent;
    } else {
      break;
    }
  }

  const nextEscalationStep = steps.find(
    (step) =>
      step.effectiveFrom > todayIso &&
      step.source === 'ESCALATION' &&
      step.previousRent !== null &&
      step.monthlyRent !== step.previousRent,
  );

  return {
    currentRent,
    nextIncreaseDate: nextEscalationStep?.effectiveFrom ?? null,
    nextRent: nextEscalationStep?.monthlyRent ?? null,
    steps,
  };
}
