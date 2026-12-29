import {
  planSchedulePaymentRollback,
  type ActiveScheduleAllocationInput,
} from './rent-schedule-payment-rollback.js';

describe('planSchedulePaymentRollback', () => {
  const schedJan = 'sched-jan';
  const schedFeb = 'sched-feb';

  const singleAlloc: ActiveScheduleAllocationInput = {
    allocationId: 'alloc-1',
    paymentId: 'pay-1',
    rentScheduleId: schedJan,
    amount: '500.00',
  };

  it('plans a full REVERSE_PAYMENT rollback for a single-payment paid schedule', () => {
    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'REVERSE_PAYMENT',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc],
    });

    expect(result.allowed).toBe(true);
    if (!result.allowed) return;

    expect(result.plan.mode).toBe('REVERSE_PAYMENT');
    expect(result.plan.targetAllocationIds).toEqual(['alloc-1']);
    expect(result.plan.allAffectedAllocationIds).toEqual(['alloc-1']);
    expect(result.plan.targetPaymentIds).toEqual(['pay-1']);
    expect(result.plan.affectedScheduleIds).toEqual([schedJan]);
    expect(result.plan.rolledBackScheduleAmount.toFixed(2)).toBe('500.00');
  });

  it('plans an UNALLOCATE_ONLY rollback without affecting sibling schedules on a multi-month payment', () => {
    const febAlloc: ActiveScheduleAllocationInput = {
      allocationId: 'alloc-2',
      paymentId: 'pay-1',
      rentScheduleId: schedFeb,
      amount: '500.00',
    };

    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'UNALLOCATE_ONLY',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc, febAlloc],
    });

    expect(result.allowed).toBe(true);
    if (!result.allowed) return;

    expect(result.plan.allAffectedAllocationIds).toEqual(['alloc-1']);
    expect(result.plan.affectedScheduleIds).toEqual([schedJan]);
    expect(result.plan.targetPaymentIds).toEqual(['pay-1']);
    expect(
      result.plan.perPaymentUnallocatedAmounts['pay-1']?.toFixed(2),
    ).toBe('500.00');
  });

  it('includes sibling schedule allocations when reversing a multi-month payment in REVERSE_PAYMENT mode', () => {
    const febAlloc: ActiveScheduleAllocationInput = {
      allocationId: 'alloc-2',
      paymentId: 'pay-1',
      rentScheduleId: schedFeb,
      amount: '500.00',
    };

    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'REVERSE_PAYMENT',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc, febAlloc],
    });

    expect(result.allowed).toBe(true);
    if (!result.allowed) return;

    expect(result.plan.targetAllocationIds).toEqual(['alloc-1']);
    expect(result.plan.allAffectedAllocationIds).toEqual([
      'alloc-1',
      'alloc-2',
    ]);
    expect(result.plan.affectedScheduleIds).toEqual([schedJan, schedFeb]);
    expect(result.plan.rolledBackScheduleAmount.toFixed(2)).toBe('500.00');
  });

  it('supports rolling back a subset of allocations on a schedule paid by multiple payments', () => {
    const partial1: ActiveScheduleAllocationInput = {
      allocationId: 'alloc-a',
      paymentId: 'pay-a',
      rentScheduleId: schedJan,
      amount: '200.00',
    };
    const partial2: ActiveScheduleAllocationInput = {
      allocationId: 'alloc-b',
      paymentId: 'pay-b',
      rentScheduleId: schedJan,
      amount: '300.00',
    };

    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'REVERSE_PAYMENT',
      scheduleActiveAllocations: [partial1, partial2],
      allPaymentActiveAllocations: [partial1, partial2],
      requestedAllocationIds: ['alloc-b', 'alloc-b'],
    });

    expect(result.allowed).toBe(true);
    if (!result.allowed) return;

    expect(result.plan.targetAllocationIds).toEqual(['alloc-b']);
    expect(result.plan.targetPaymentIds).toEqual(['pay-b']);
    expect(result.plan.rolledBackScheduleAmount.toFixed(2)).toBe('300.00');
  });

  it('blocks rollback on a voided rent schedule', () => {
    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: true,
      mode: 'REVERSE_PAYMENT',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc],
    });

    expect(result.allowed).toBe(false);
    if (result.allowed) return;
    expect(result.code).toBe('SCHEDULE_VOIDED');
  });

  it('blocks rollback when schedule has no active allocations', () => {
    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'UNALLOCATE_ONLY',
      scheduleActiveAllocations: [],
      allPaymentActiveAllocations: [],
    });

    expect(result.allowed).toBe(false);
    if (result.allowed) return;
    expect(result.code).toBe('NO_ACTIVE_ALLOCATIONS');
  });

  it('blocks rollback when requestedAllocationIds contains an unknown or already reversed ID', () => {
    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'REVERSE_PAYMENT',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc],
      requestedAllocationIds: ['alloc-1', 'alloc-missing'],
    });

    expect(result.allowed).toBe(false);
    if (result.allowed) return;
    expect(result.code).toBe('INVALID_ALLOCATION_IDS');
  });

  it('blocks rollback when requestedAllocationIds is empty', () => {
    const result = planSchedulePaymentRollback({
      targetScheduleId: schedJan,
      isVoided: false,
      mode: 'UNALLOCATE_ONLY',
      scheduleActiveAllocations: [singleAlloc],
      allPaymentActiveAllocations: [singleAlloc],
      requestedAllocationIds: [],
    });

    expect(result.allowed).toBe(false);
    if (result.allowed) return;
    expect(result.code).toBe('INVALID_ALLOCATION_IDS');
  });
});
