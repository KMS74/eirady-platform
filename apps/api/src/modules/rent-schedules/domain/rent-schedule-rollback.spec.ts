import {
  evaluateScheduleRollback,
  extractScheduleSnapshot,
  type CurrentRentScheduleState,
  type RollbackContext,
} from './rent-schedule-rollback.js';

function makeCurrent(
  overrides: Partial<CurrentRentScheduleState> = {},
): CurrentRentScheduleState {
  return {
    dueDateIso: '2026-06-05',
    amountDue: '15000.00',
    notes: 'Adjusted rent',
    isVoided: false,
    voidReason: null,
    periodStartIso: '2026-06-01',
    ...overrides,
  };
}

function makeContext(
  overrides: Partial<RollbackContext> = {},
): RollbackContext {
  return {
    validAllocatedAmount: '0.00',
    leaseStatus: 'ACTIVE',
    leaseTerminatedAtIso: null,
    ...overrides,
  };
}

describe('extractScheduleSnapshot', () => {
  it('parses valid snapshot fields and ignores unknown properties', () => {
    expect(
      extractScheduleSnapshot({
        dueDate: '2026-06-01',
        amountDue: '12000.00',
        notes: null,
        isVoided: false,
        extra: 'ignored',
      }),
    ).toEqual({
      dueDate: '2026-06-01',
      amountDue: '12000.00',
      notes: null,
      isVoided: false,
    });
  });

  it('returns null for empty or non-object values', () => {
    expect(extractScheduleSnapshot(null)).toBeNull();
    expect(extractScheduleSnapshot({})).toBeNull();
    expect(extractScheduleSnapshot('invalid')).toBeNull();
  });
});

describe('evaluateScheduleRollback', () => {
  it('reverts a controlled edit (UPDATE) back to previous dueDate, amountDue, and notes', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent(),
      entryAction: 'UPDATE',
      beforeSnapshot: {
        dueDate: '2026-06-01',
        amountDue: '12000.00',
        notes: null,
      },
      context: makeContext(),
    });

    expect(result).toEqual({
      allowed: true,
      target: {
        dueDateIso: '2026-06-01',
        amountDue: '12000.00',
        notes: null,
        isVoided: false,
        voidReason: null,
      },
    });
  });

  it('restores (un-voids) a manually voided schedule from an ARCHIVE entry', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent({
        isVoided: true,
        voidReason: 'Accidental void',
      }),
      entryAction: 'ARCHIVE',
      beforeSnapshot: { isVoided: false },
      context: makeContext(),
    });

    expect(result).toEqual({
      allowed: true,
      target: {
        dueDateIso: '2026-06-05',
        amountDue: '15000.00',
        notes: 'Adjusted rent',
        isVoided: false,
        voidReason: null,
      },
    });
  });

  it('blocks restoring a schedule voided due to early lease termination', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent({
        isVoided: true,
        periodStartIso: '2026-08-01',
      }),
      entryAction: 'ARCHIVE',
      beforeSnapshot: { isVoided: false },
      context: makeContext({
        leaseStatus: 'TERMINATED',
        leaseTerminatedAtIso: '2026-07-15',
      }),
    });

    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('LEASE_TERMINATED');
    }
  });

  it('blocks rolling back amountDue below already allocated payments', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent({ amountDue: '15000.00' }),
      entryAction: 'UPDATE',
      beforeSnapshot: {
        dueDate: '2026-06-05',
        amountDue: '10000.00',
        notes: 'Adjusted rent',
      },
      context: makeContext({ validAllocatedAmount: '12000.00' }),
    });

    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('BELOW_ALLOCATED');
    }
  });

  it('blocks rolling back an edit on a currently voided schedule', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent({ isVoided: true }),
      entryAction: 'UPDATE',
      beforeSnapshot: {
        dueDate: '2026-06-01',
        amountDue: '12000.00',
        notes: null,
      },
      context: makeContext(),
    });

    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('SCHEDULE_VOIDED');
    }
  });

  it('blocks re-voiding via REVERSE rollback when active allocations exist', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent({ isVoided: false }),
      entryAction: 'REVERSE',
      beforeSnapshot: { isVoided: true, voidReason: 'Old void' },
      context: makeContext({ validAllocatedAmount: '5000.00' }),
    });

    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('HAS_ALLOCATIONS');
    }
  });

  it('blocks no-op rollbacks when schedule already matches the snapshot', () => {
    const result = evaluateScheduleRollback({
      current: makeCurrent(),
      entryAction: 'UPDATE',
      beforeSnapshot: {
        dueDate: '2026-06-05',
        amountDue: '15000.00',
        notes: 'Adjusted rent',
        isVoided: false,
      },
      context: makeContext(),
    });

    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('NO_CHANGES');
    }
  });
});
