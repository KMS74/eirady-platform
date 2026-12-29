import {
  evaluateUnitDeletionEligibility,
  type UnitDeletionDependencies,
} from './unit-deletion.js';

function makeDeps(
  overrides: Partial<UnitDeletionDependencies> = {},
): UnitDeletionDependencies {
  return {
    activeLeasesCount: 0,
    draftLeasesCount: 0,
    historicalLeasesCount: 0,
    rentSchedulesCount: 0,
    expensesCount: 0,
    ...overrides,
  };
}

describe('evaluateUnitDeletionEligibility', () => {
  it('allows deleting a clean unit with no leases, rent schedules, or expenses', () => {
    expect(evaluateUnitDeletionEligibility(makeDeps())).toEqual({
      allowed: true,
    });
  });

  it('blocks deletion when an active lease exists', () => {
    const result = evaluateUnitDeletionEligibility(
      makeDeps({ activeLeasesCount: 1 }),
    );
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('ACTIVE_LEASE');
    }
  });

  it('blocks deletion when a draft lease exists', () => {
    const result = evaluateUnitDeletionEligibility(
      makeDeps({ draftLeasesCount: 2 }),
    );
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('DRAFT_LEASE');
    }
  });

  it('blocks deletion when historical leases or rent schedules exist', () => {
    const withHistorical = evaluateUnitDeletionEligibility(
      makeDeps({ historicalLeasesCount: 1 }),
    );
    expect(withHistorical.allowed).toBe(false);
    if (!withHistorical.allowed) {
      expect(withHistorical.code).toBe('HISTORICAL_LEASES');
    }

    const withSchedules = evaluateUnitDeletionEligibility(
      makeDeps({ rentSchedulesCount: 3 }),
    );
    expect(withSchedules.allowed).toBe(false);
    if (!withSchedules.allowed) {
      expect(withSchedules.code).toBe('HISTORICAL_LEASES');
    }
  });

  it('blocks deletion when linked expenses exist', () => {
    const result = evaluateUnitDeletionEligibility(
      makeDeps({ expensesCount: 1 }),
    );
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('LINKED_EXPENSES');
    }
  });

  it('prioritizes active lease over draft, historical, and expense blockers', () => {
    const result = evaluateUnitDeletionEligibility(
      makeDeps({
        activeLeasesCount: 1,
        draftLeasesCount: 1,
        historicalLeasesCount: 2,
        expensesCount: 5,
      }),
    );
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.code).toBe('ACTIVE_LEASE');
    }
  });
});
