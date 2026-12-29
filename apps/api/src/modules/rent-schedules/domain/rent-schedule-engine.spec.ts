import {
  buildMonthlyScheduleSpecs,
  deriveRentScheduleFinancialState,
} from './rent-schedule-engine.js';

describe('rent-schedule-engine', () => {
  it('clamps month-end dueDay=31 across 30-day months, non-leap Feb 28, and leap-year Feb 29 without day drift', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2027-01-01',
      endDateIso: '2028-03-31',
      dueDay: 31,
      baseMonthlyRent: '15000.00',
    });

    expect(specs).toHaveLength(15);
    expect(specs[0]?.dueDateIso).toBe('2027-01-31');
    expect(specs[1]?.dueDateIso).toBe('2027-02-28'); // 2027 non-leap
    expect(specs[2]?.dueDateIso).toBe('2027-03-31'); // recovers back to 31
    expect(specs[3]?.dueDateIso).toBe('2027-04-30'); // 30-day month
    expect(specs[13]?.dueDateIso).toBe('2028-02-29'); // 2028 leap year!
    expect(specs[14]?.dueDateIso).toBe('2028-03-31');
  });

  it('handles mid-month lease periods cleanly and applies effective-date rent amendments only to future periods', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-06-15',
      endDateIso: '2026-10-14',
      dueDay: 15,
      baseMonthlyRent: '10000.00',
      amendments: [
        {
          effectiveFromPeriodStartIso: '2026-08-15',
          newRent: '12500.00',
        },
      ],
    });

    expect(specs).toHaveLength(4);
    expect(specs.map((s) => s.periodStartIso)).toEqual([
      '2026-06-15',
      '2026-07-15',
      '2026-08-15',
      '2026-09-15',
    ]);
    expect(specs.map((s) => s.periodEndIso)).toEqual([
      '2026-07-14',
      '2026-08-14',
      '2026-09-14',
      '2026-10-14',
    ]);
    expect(specs.map((s) => s.amountDue.toFixed(2))).toEqual([
      '10000.00',
      '10000.00',
      '12500.00',
      '12500.00',
    ]);
  });

  it('derives schedule payment statuses and overdue partial remainder flags deterministically', () => {
    expect(
      deriveRentScheduleFinancialState({
        amountDue: '10000.00',
        validAllocatedAmount: '0.00',
        dueDateIso: '2026-12-20',
        todayIso: '2026-12-12',
        isVoided: false,
      }).status,
    ).toBe('UPCOMING');

    expect(
      deriveRentScheduleFinancialState({
        amountDue: '10000.00',
        validAllocatedAmount: '0.00',
        dueDateIso: '2026-12-12',
        todayIso: '2026-12-12',
        isVoided: false,
      }).status,
    ).toBe('DUE');

    expect(
      deriveRentScheduleFinancialState({
        amountDue: '10000.00',
        validAllocatedAmount: '0.00',
        dueDateIso: '2026-12-01',
        todayIso: '2026-12-12',
        isVoided: false,
      }).status,
    ).toBe('OVERDUE');

    const partialOverdue = deriveRentScheduleFinancialState({
      amountDue: '10000.00',
      validAllocatedAmount: '4500.00',
      dueDateIso: '2026-12-01',
      todayIso: '2026-12-12',
      isVoided: false,
    });
    expect(partialOverdue).toEqual({
      status: 'PARTIALLY_PAID',
      allocatedAmount: '4500.00',
      outstandingAmount: '5500.00',
      isOverdueRemainder: true,
    });

    const paid = deriveRentScheduleFinancialState({
      amountDue: '10000.00',
      validAllocatedAmount: '10000.00',
      dueDateIso: '2026-12-01',
      todayIso: '2026-12-12',
      isVoided: false,
    });
    expect(paid.status).toBe('PAID');
    expect(paid.outstandingAmount).toBe('0.00');

    const voided = deriveRentScheduleFinancialState({
      amountDue: '10000.00',
      validAllocatedAmount: '0.00',
      dueDateIso: '2026-12-01',
      todayIso: '2026-12-12',
      isVoided: true,
    });
    expect(voided.status).toBe('VOIDED');
    expect(voided.outstandingAmount).toBe('0.00');
  });
});
