import { BadRequestException, ConflictException } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import {
  computeFifoAllocationPlan,
  computeManualAllocationPlan,
  type AllocatableScheduleState,
} from './payment-allocation-engine.js';

function makeSchedule(
  id: string,
  dueDateIso: string,
  amountDue: string,
  alreadyAllocated: string = '0.00',
  isVoided: boolean = false,
): AllocatableScheduleState {
  return {
    id,
    dueDateIso,
    periodStartIso: dueDateIso,
    amountDue: new Decimal(amountDue),
    alreadyAllocated: new Decimal(alreadyAllocated),
    isVoided,
  };
}

describe('payment-allocation-engine', () => {
  it('allocates FIFO across partially paid, unpaid, and multiple future schedules while skipping paid and voided ones', () => {
    const schedules: AllocatableScheduleState[] = [
      makeSchedule('s-void', '2026-08-01', '10000.00', '0.00', true),
      makeSchedule('s-paid', '2026-09-01', '10000.00', '10000.00'),
      makeSchedule('s-oct', '2026-10-01', '10000.00', '4000.00'), // 6,000 remaining
      makeSchedule('s-nov', '2026-11-01', '10000.00', '0.00'), // 10,000 remaining
      makeSchedule('s-dec', '2026-12-01', '10000.00', '0.00'), // 10,000 remaining
    ];

    // Pay 20,000.55 EGP -> 6,000 to Oct, 10,000 to Nov, 4,000.55 to Dec, 0 remainder
    const plan = computeFifoAllocationPlan('20000.55', schedules);
    expect(plan.allocations.map((a) => [a.rentScheduleId, a.amount.toFixed(2)])).toEqual([
      ['s-oct', '6000.00'],
      ['s-nov', '10000.00'],
      ['s-dec', '4000.55'],
    ]);
    expect(plan.totalAllocated.toFixed(2)).toBe('20000.55');
    expect(plan.unallocatedRemainder.toFixed(2)).toBe('0.00');
  });

  it('retains overpayment beyond all schedules as unallocated lease credit (advance payment)', () => {
    const schedules = [makeSchedule('s-dec', '2026-12-01', '12000.00')];

    const plan = computeFifoAllocationPlan('15500.25', schedules);
    expect(plan.allocations).toHaveLength(1);
    expect(plan.allocations[0]?.amount.toFixed(2)).toBe('12000.00');
    expect(plan.totalAllocated.toFixed(2)).toBe('12000.00');
    expect(plan.unallocatedRemainder.toFixed(2)).toBe('3500.25');
  });

  it('supports manual allocation targeting specific schedules and leaves remainder as lease credit', () => {
    const schedules = [
      makeSchedule('s-nov', '2026-11-01', '10000.00'),
      makeSchedule('s-dec', '2026-12-01', '10000.00'),
    ];

    const plan = computeManualAllocationPlan('15000.00', schedules, [
      { rentScheduleId: 's-dec', amount: '10000.00' },
    ]);

    expect(plan.allocations).toHaveLength(1);
    expect(plan.allocations[0]?.rentScheduleId).toBe('s-dec');
    expect(plan.totalAllocated.toFixed(2)).toBe('10000.00');
    expect(plan.unallocatedRemainder.toFixed(2)).toBe('5000.00');
  });

  it('rejects manual over-allocation above schedule remaining due (Invariants 1 & 3)', () => {
    const schedules = [
      makeSchedule('s-nov', '2026-11-01', '10000.00', '7000.00'),
    ];

    expect(() =>
      computeManualAllocationPlan('5000.00', schedules, [
        { rentScheduleId: 's-nov', amount: '3000.01' },
      ]),
    ).toThrow(ConflictException);
  });

  it('rejects manual allocations whose total exceeds payment amount (Invariant 2)', () => {
    const schedules = [
      makeSchedule('s-nov', '2026-11-01', '10000.00'),
      makeSchedule('s-dec', '2026-12-01', '10000.00'),
    ];

    expect(() =>
      computeManualAllocationPlan('12000.00', schedules, [
        { rentScheduleId: 's-nov', amount: '8000.00' },
        { rentScheduleId: 's-dec', amount: '4000.01' },
      ]),
    ).toThrow(ConflictException);
  });

  it('rejects duplicate schedule IDs and voided schedules in manual mode', () => {
    const schedules = [
      makeSchedule('s-nov', '2026-11-01', '10000.00'),
      makeSchedule('s-void', '2026-12-01', '10000.00', '0.00', true),
    ];

    expect(() =>
      computeManualAllocationPlan('5000.00', schedules, [
        { rentScheduleId: 's-nov', amount: '2000.00' },
        { rentScheduleId: 's-nov', amount: '2000.00' },
      ]),
    ).toThrow(BadRequestException);

    expect(() =>
      computeManualAllocationPlan('5000.00', schedules, [
        { rentScheduleId: 's-void', amount: '2000.00' },
      ]),
    ).toThrow(ConflictException);
  });
});
