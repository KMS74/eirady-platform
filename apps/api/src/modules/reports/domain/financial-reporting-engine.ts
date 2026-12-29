import {
  ExpenseCategory,
  type ExpenseCategory as ExpenseCategoryType,
  type ExpenseCategoryBreakdownDto,
  type MonthlyCashFlowPointDto,
} from '@pms/shared';
import { Decimal } from 'decimal.js';
import { parseIsoDateToUtcMidnight } from '../../../common/utils/date.utils.js';
import {
  ZERO_DECIMAL,
  toMoneyString,
} from '../../../common/utils/decimal.utils.js';

function toDecimal(value: Decimal | string | number): Decimal {
  return value instanceof Decimal ? value : new Decimal(value);
}

export interface LedgerScheduleInput {
  dueDateIso: string;
  amountDue: Decimal | string;
  validAllocated: Decimal | string;
  isVoided: boolean;
}

export interface LedgerPaymentInput {
  paymentDateIso: string;
  amount: Decimal | string;
  isReversed: boolean;
}

export interface LedgerExpenseInput {
  expenseDateIso: string;
  amount: Decimal | string;
  category: ExpenseCategoryType;
  isReversed: boolean;
}

const MS_PER_DAY = 86_400_000;

/**
 * Computes the signed integer number of calendar days from `fromIso` to `toIso`.
 * Positive when `toIso > fromIso`.
 */
export function diffCalendarDays(fromIso: string, toIso: string): number {
  const fromUtc = parseIsoDateToUtcMidnight(fromIso).getTime();
  const toUtc = parseIsoDateToUtcMidnight(toIso).getTime();
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Returns YYYY-MM calendar months inclusively from `fromIso` through `toIso`.
 */
export function enumerateMonthsBetween(
  fromIso: string,
  toIso: string,
): string[] {
  if (toIso < fromIso) {
    return [];
  }
  const start = parseIsoDateToUtcMidnight(fromIso);
  const end = parseIsoDateToUtcMidnight(toIso);

  const months: string[] = [];
  let year = start.getUTCFullYear();
  let month = start.getUTCMonth() + 1;
  const endYear = end.getUTCFullYear();
  const endMonth = end.getUTCMonth() + 1;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return months;
}

/**
 * Returns the first and last ISO calendar dates (YYYY-MM-DD) for a given month offset
 * relative to `referenceIso`.
 */
export function getMonthDateBounds(
  year: number,
  month1Based: number,
): { fromDate: string; toDate: string } {
  const lastDay = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const mm = String(month1Based).padStart(2, '0');
  return {
    fromDate: `${year}-${mm}-01`,
    toDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Computes percentage (0..100+ rounded to 1 decimal place) safely using Decimal.js.
 */
export function computeRatePercent(
  numerator: Decimal | string | number,
  denominator: Decimal | string | number,
): number {
  const den = toDecimal(denominator);
  if (den.lte(ZERO_DECIMAL)) {
    return 0;
  }
  const num = toDecimal(numerator);
  if (num.lte(ZERO_DECIMAL)) {
    return 0;
  }
  return Number(
    num.div(den).mul(100).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toFixed(1),
  );
}

/**
 * Computes core cash-basis and contractual metrics over a reporting window `[fromIso, toIso]`.
 * Strictly excludes voided schedules, reversed payments, and reversed expenses.
 */
export function summarizePeriodFinancials(input: {
  fromDate: string;
  toDate: string;
  asOfDate: string;
  schedules: readonly LedgerScheduleInput[];
  payments: readonly LedgerPaymentInput[];
  expenses: readonly LedgerExpenseInput[];
}): {
  expectedRent: Decimal;
  allocatedForPeriod: Decimal;
  collectedRent: Decimal;
  outstandingRent: Decimal;
  overdueRent: Decimal;
  totalExpenses: Decimal;
  netCashFlow: Decimal;
  collectionRate: number;
} {
  let expectedRent = ZERO_DECIMAL;
  let allocatedForPeriod = ZERO_DECIMAL;
  let outstandingRent = ZERO_DECIMAL;
  let overdueRent = ZERO_DECIMAL;

  for (const sched of input.schedules) {
    if (sched.isVoided) {
      continue;
    }
    const amountDue = toDecimal(sched.amountDue);
    const allocated = toDecimal(sched.validAllocated);
    const remaining = Decimal.max(ZERO_DECIMAL, amountDue.minus(allocated));

    if (sched.dueDateIso >= input.fromDate && sched.dueDateIso <= input.toDate) {
      expectedRent = expectedRent.plus(amountDue);
      allocatedForPeriod = allocatedForPeriod.plus(
        Decimal.min(amountDue, allocated),
      );
    }

    if (sched.dueDateIso <= input.asOfDate && remaining.gt(ZERO_DECIMAL)) {
      outstandingRent = outstandingRent.plus(remaining);
      if (sched.dueDateIso < input.asOfDate) {
        overdueRent = overdueRent.plus(remaining);
      }
    }
  }

  let collectedRent = ZERO_DECIMAL;
  for (const pay of input.payments) {
    if (pay.isReversed) {
      continue;
    }
    if (
      pay.paymentDateIso >= input.fromDate &&
      pay.paymentDateIso <= input.toDate
    ) {
      collectedRent = collectedRent.plus(toDecimal(pay.amount));
    }
  }

  let totalExpenses = ZERO_DECIMAL;
  for (const exp of input.expenses) {
    if (exp.isReversed) {
      continue;
    }
    if (
      exp.expenseDateIso >= input.fromDate &&
      exp.expenseDateIso <= input.toDate
    ) {
      totalExpenses = totalExpenses.plus(toDecimal(exp.amount));
    }
  }

  const netCashFlow = collectedRent.minus(totalExpenses);
  const collectionRate = computeRatePercent(allocatedForPeriod, expectedRent);

  return {
    expectedRent,
    allocatedForPeriod,
    collectedRent,
    outstandingRent,
    overdueRent,
    totalExpenses,
    netCashFlow,
    collectionRate,
  };
}

/**
 * Builds an ordered month-by-month cash flow series covering every calendar month
 * from `fromDate` to `toDate` (zero-filling months with no activity).
 */
export function buildMonthlyCashFlowSeries(input: {
  fromDate: string;
  toDate: string;
  schedules: readonly LedgerScheduleInput[];
  payments: readonly LedgerPaymentInput[];
  expenses: readonly LedgerExpenseInput[];
}): MonthlyCashFlowPointDto[] {
  const months = enumerateMonthsBetween(input.fromDate, input.toDate);
  const buckets = new Map<
    string,
    {
      expected: Decimal;
      allocated: Decimal;
      collected: Decimal;
      expenses: Decimal;
    }
  >();

  for (const month of months) {
    buckets.set(month, {
      expected: ZERO_DECIMAL,
      allocated: ZERO_DECIMAL,
      collected: ZERO_DECIMAL,
      expenses: ZERO_DECIMAL,
    });
  }

  for (const sched of input.schedules) {
    if (
      sched.isVoided ||
      sched.dueDateIso < input.fromDate ||
      sched.dueDateIso > input.toDate
    ) {
      continue;
    }
    const bucket = buckets.get(sched.dueDateIso.slice(0, 7));
    if (!bucket) continue;
    const due = toDecimal(sched.amountDue);
    const alloc = Decimal.min(due, toDecimal(sched.validAllocated));
    bucket.expected = bucket.expected.plus(due);
    bucket.allocated = bucket.allocated.plus(alloc);
  }

  for (const pay of input.payments) {
    if (
      pay.isReversed ||
      pay.paymentDateIso < input.fromDate ||
      pay.paymentDateIso > input.toDate
    ) {
      continue;
    }
    const bucket = buckets.get(pay.paymentDateIso.slice(0, 7));
    if (!bucket) continue;
    bucket.collected = bucket.collected.plus(toDecimal(pay.amount));
  }

  for (const exp of input.expenses) {
    if (
      exp.isReversed ||
      exp.expenseDateIso < input.fromDate ||
      exp.expenseDateIso > input.toDate
    ) {
      continue;
    }
    const bucket = buckets.get(exp.expenseDateIso.slice(0, 7));
    if (!bucket) continue;
    bucket.expenses = bucket.expenses.plus(toDecimal(exp.amount));
  }

  return months.map((month) => {
    const b = buckets.get(month)!;
    const net = b.collected.minus(b.expenses);
    return {
      month,
      expectedRent: toMoneyString(b.expected),
      collectedRent: toMoneyString(b.collected),
      expenses: toMoneyString(b.expenses),
      netCashFlow: toMoneyString(net),
      collectionRate: computeRatePercent(b.allocated, b.expected),
    };
  });
}

/**
 * Groups valid (non-reversed) expenses by category with percentage shares sorted descending.
 */
export function buildExpenseCategoryBreakdown(
  expenses: readonly LedgerExpenseInput[],
): ExpenseCategoryBreakdownDto[] {
  const totals = new Map<
    ExpenseCategoryType,
    { amount: Decimal; count: number }
  >();
  let grandTotal = ZERO_DECIMAL;

  for (const exp of expenses) {
    if (exp.isReversed) continue;
    const amt = toDecimal(exp.amount);
    grandTotal = grandTotal.plus(amt);
    const current = totals.get(exp.category) ?? {
      amount: ZERO_DECIMAL,
      count: 0,
    };
    current.amount = current.amount.plus(amt);
    current.count += 1;
    totals.set(exp.category, current);
  }

  const orderedCategories = Object.values(ExpenseCategory);
  const rows: ExpenseCategoryBreakdownDto[] = [];

  for (const cat of orderedCategories) {
    const entry = totals.get(cat);
    if (!entry || entry.count === 0) continue;
    rows.push({
      category: cat,
      totalAmount: toMoneyString(entry.amount),
      count: entry.count,
      sharePercent: computeRatePercent(entry.amount, grandTotal),
    });
  }

  return rows.sort((a, b) =>
    toDecimal(b.totalAmount).comparedTo(toDecimal(a.totalAmount)),
  );
}
