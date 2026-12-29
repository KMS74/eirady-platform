import {
  RentEscalationType,
  RentRoundingMode,
  applyEscalationMoney,
  computeEscalationTimeline,
} from '@eirady/shared';
import { buildMonthlyScheduleSpecs } from './rent-schedule-engine.js';

describe('rent-schedule-engine: automatic rent escalation', () => {
  it('compounds 10% yearly escalation across a 3-year lease (10,000 -> 11,000 -> 12,100)', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2028-12-31',
      dueDay: 5,
      baseMonthlyRent: '10000.00',
      escalation: {
        type: RentEscalationType.PERCENT,
        value: '10.00',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      },
    });

    expect(specs).toHaveLength(36);
    expect(specs[0]?.amountDue.toFixed(2)).toBe('10000.00');
    expect(specs[11]?.amountDue.toFixed(2)).toBe('10000.00');
    expect(specs[12]?.periodStartIso).toBe('2027-01-01');
    expect(specs[12]?.amountDue.toFixed(2)).toBe('11000.00');
    expect(specs[23]?.amountDue.toFixed(2)).toBe('11000.00');
    expect(specs[24]?.periodStartIso).toBe('2028-01-01');
    expect(specs[24]?.amountDue.toFixed(2)).toBe('12100.00');
    expect(specs[35]?.amountDue.toFixed(2)).toBe('12100.00');
  });

  it('applies fixed EGP escalation steps every 12 months (8,000 -> 8,500 -> 9,000)', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2028-12-31',
      dueDay: 1,
      baseMonthlyRent: '8000.00',
      escalation: {
        type: RentEscalationType.FIXED_AMOUNT,
        value: '500.00',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      },
    });

    expect(specs[0]?.amountDue.toFixed(2)).toBe('8000.00');
    expect(specs[12]?.amountDue.toFixed(2)).toBe('8500.00');
    expect(specs[24]?.amountDue.toFixed(2)).toBe('9000.00');
  });

  it('supports semi-annual (6-month) escalation intervals', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2027-12-31',
      dueDay: 1,
      baseMonthlyRent: '10000.00',
      escalation: {
        type: RentEscalationType.FIXED_AMOUNT,
        value: '250.00',
        intervalMonths: 6,
        rounding: RentRoundingMode.NEAREST_1,
      },
    });

    expect(specs).toHaveLength(24);
    expect(specs[0]?.amountDue.toFixed(2)).toBe('10000.00');
    expect(specs[5]?.amountDue.toFixed(2)).toBe('10000.00');
    expect(specs[6]?.amountDue.toFixed(2)).toBe('10250.00');
    expect(specs[12]?.amountDue.toFixed(2)).toBe('10500.00');
    expect(specs[18]?.amountDue.toFixed(2)).toBe('10750.00');
  });

  it('applies HALF_UP rounding modes accurately and compounds step-by-step on rounded rents', () => {
    // 7777 * 1.10 = 8554.70
    expect(
      applyEscalationMoney('7777.00', 1, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NONE,
      }),
    ).toBe('8554.70');

    // NEAREST_1: 8554.70 -> 8555.00; step 2: 8555 * 1.10 = 9410.50 -> 9411.00
    expect(
      applyEscalationMoney('7777.00', 1, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      }),
    ).toBe('8555.00');
    expect(
      applyEscalationMoney('7777.00', 2, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      }),
    ).toBe('9411.00');

    // NEAREST_5: 8554.70 -> 8555.00; 7775 * 1.10 = 8552.50 -> 8555.00 (HALF_UP)
    expect(
      applyEscalationMoney('7775.00', 1, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_5,
      }),
    ).toBe('8555.00');

    // NEAREST_10: 8554.70 -> 8550.00; 8555.00 -> 8560.00
    expect(
      applyEscalationMoney('7777.00', 1, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_10,
      }),
    ).toBe('8550.00');
    expect(
      applyEscalationMoney('7780.00', 1, {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_10,
      }),
    ).toBe('8560.00');
  });

  it('rebases subsequent escalation steps when a manual RentAmendment is applied mid-term', () => {
    // Base 10,000 + 10%/yr -> Year 2 starts at 11,000
    // Manual amendment in Year 2 (2027-06-01) sets 12,000 -> Year 3 compounds 12,000 * 1.10 = 13,200
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2028-12-31',
      dueDay: 1,
      baseMonthlyRent: '10000.00',
      escalation: {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      },
      amendments: [
        {
          effectiveFromPeriodStartIso: '2027-06-01',
          newRent: '12000.00',
        },
      ],
    });

    expect(specs[0]?.amountDue.toFixed(2)).toBe('10000.00'); // 2026-01
    expect(specs[12]?.amountDue.toFixed(2)).toBe('11000.00'); // 2027-01 (auto-escalated)
    expect(specs[16]?.amountDue.toFixed(2)).toBe('11000.00'); // 2027-05
    expect(specs[17]?.periodStartIso).toBe('2027-06-01');
    expect(specs[17]?.amountDue.toFixed(2)).toBe('12000.00'); // 2027-06 (manual amend)
    expect(specs[23]?.amountDue.toFixed(2)).toBe('12000.00'); // 2027-12
    expect(specs[24]?.periodStartIso).toBe('2028-01-01');
    expect(specs[24]?.amountDue.toFixed(2)).toBe('13200.00'); // 2028-01 (12,000 * 1.10)
  });

  it('keeps rent unchanged when lease term is shorter than the escalation interval', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2026-10-31',
      dueDay: 5,
      baseMonthlyRent: '9500.00',
      escalation: {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      },
    });

    expect(specs).toHaveLength(10);
    expect(specs.every((s) => s.amountDue.toFixed(2) === '9500.00')).toBe(true);
  });

  it('preserves escalation step boundaries on month-end anchored leases (Jan 31 start)', () => {
    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2027-01-31',
      endDateIso: '2029-01-30',
      dueDay: 31,
      baseMonthlyRent: '10000.00',
      escalation: {
        type: RentEscalationType.PERCENT,
        value: '10',
        intervalMonths: 12,
        rounding: RentRoundingMode.NEAREST_1,
      },
    });

    expect(specs).toHaveLength(24);
    expect(specs[11]?.amountDue.toFixed(2)).toBe('10000.00');
    expect(specs[12]?.periodStartIso).toBe('2028-01-31');
    expect(specs[12]?.amountDue.toFixed(2)).toBe('11000.00');
    expect(specs[23]?.amountDue.toFixed(2)).toBe('11000.00');
  });

  it('maintains 100% parity between API buildMonthlyScheduleSpecs and shared computeEscalationTimeline', () => {
    const rule = {
      type: RentEscalationType.PERCENT,
      value: '12.50',
      intervalMonths: 12,
      rounding: RentRoundingMode.NEAREST_5,
    };
    const amendments = [
      { effectiveFromPeriodStartIso: '2027-07-01', newRent: '15000.00' },
    ];

    const specs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2029-12-31',
      dueDay: 5,
      baseMonthlyRent: '11234.00',
      escalation: rule,
      amendments,
    });

    const timeline = computeEscalationTimeline({
      startDateIso: '2026-01-01',
      endDateIso: '2029-12-31',
      baseMonthlyRent: '11234.00',
      escalation: rule,
      amendments,
      todayIso: '2026-06-15',
    });

    expect(timeline.steps.length).toBe(5); // base + y2 esc + y2 amend + y3 esc + y4 esc
    expect(timeline.currentRent).toBe(specs[0]?.amountDue.toFixed(2));
    expect(timeline.nextIncreaseDate).toBe('2027-01-01');
    expect(timeline.nextRent).toBe(specs[12]?.amountDue.toFixed(2));

    for (const spec of specs) {
      const matchingStep = timeline.steps.find(
        (step) =>
          step.effectiveFrom <= spec.periodStartIso &&
          spec.periodStartIso <= step.periodEnd,
      );
      expect(matchingStep).toBeDefined();
      expect(matchingStep?.monthlyRent).toBe(spec.amountDue.toFixed(2));
    }
  });
});
