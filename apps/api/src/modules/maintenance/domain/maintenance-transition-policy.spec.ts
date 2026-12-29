import {
  CostBearer,
  ExpenseCategory,
  MaintenanceCategory,
  MaintenanceStatus,
  mapInspectionAreaToMaintenanceCategory,
  mapMaintenanceCategoryToExpenseCategory,
} from '@eirady/shared';
import {
  evaluateMaintenanceDelete,
  evaluateMaintenanceMutation,
  evaluateMaintenanceResolution,
  evaluateMaintenanceStatusTransition,
} from './maintenance-transition-policy.js';

describe('maintenance-transition-policy', () => {
  it('enforces valid OPEN/IN_PROGRESS/CANCELED transitions and blocks terminal statuses', () => {
    expect(
      evaluateMaintenanceStatusTransition({
        from: MaintenanceStatus.OPEN,
        to: MaintenanceStatus.IN_PROGRESS,
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateMaintenanceStatusTransition({
        from: MaintenanceStatus.IN_PROGRESS,
        to: MaintenanceStatus.CANCELED,
      }),
    ).toEqual({ allowed: true });

    const useResolve = evaluateMaintenanceStatusTransition({
      from: MaintenanceStatus.OPEN,
      to: MaintenanceStatus.RESOLVED,
    });
    expect(useResolve.allowed).toBe(false);
    if (!useResolve.allowed) expect(useResolve.code).toBe('USE_RESOLVE_ENDPOINT');

    const closed = evaluateMaintenanceStatusTransition({
      from: MaintenanceStatus.RESOLVED,
      to: MaintenanceStatus.IN_PROGRESS,
    });
    expect(closed.allowed).toBe(false);
    if (!closed.allowed) expect(closed.code).toBe('MAINTENANCE_TERMINAL_STATUS');

    expect(evaluateMaintenanceMutation(MaintenanceStatus.CANCELED).allowed).toBe(
      false,
    );
  });

  it('allows deleting only OPEN tickets without financial links', () => {
    expect(
      evaluateMaintenanceDelete({
        status: MaintenanceStatus.OPEN,
        hasExpense: false,
        hasDepositDeduction: false,
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateMaintenanceDelete({
        status: MaintenanceStatus.IN_PROGRESS,
        hasExpense: false,
        hasDepositDeduction: false,
      }).allowed,
    ).toBe(false);

    expect(
      evaluateMaintenanceDelete({
        status: MaintenanceStatus.OPEN,
        hasExpense: true,
        hasDepositDeduction: false,
      }).allowed,
    ).toBe(false);
  });

  it('validates OWNER, TENANT, and SHARED resolution splits cleanly', () => {
    expect(
      evaluateMaintenanceResolution({
        status: MaintenanceStatus.IN_PROGRESS,
        costBearer: CostBearer.OWNER,
        actualCost: 1200,
        expenseAmount: 1200,
        deductAmount: null,
        hasLease: false,
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateMaintenanceResolution({
        status: MaintenanceStatus.OPEN,
        costBearer: CostBearer.SHARED,
        actualCost: 2000,
        expenseAmount: 1200,
        deductAmount: 800,
        hasLease: true,
      }),
    ).toEqual({ allowed: true });

    const noLease = evaluateMaintenanceResolution({
      status: MaintenanceStatus.OPEN,
      costBearer: CostBearer.TENANT,
      actualCost: 500,
      expenseAmount: null,
      deductAmount: 500,
      hasLease: false,
    });
    expect(noLease.allowed).toBe(false);
    if (!noLease.allowed) {
      expect(noLease.code).toBe('MAINTENANCE_DEDUCTION_REQUIRES_LEASE');
    }

    const overflowSplit = evaluateMaintenanceResolution({
      status: MaintenanceStatus.OPEN,
      costBearer: CostBearer.SHARED,
      actualCost: 1000,
      expenseAmount: 700,
      deductAmount: 500,
      hasLease: true,
    });
    expect(overflowSplit.allowed).toBe(false);
    if (!overflowSplit.allowed) {
      expect(overflowSplit.code).toBe('SPLIT_EXCEEDS_ACTUAL_COST');
    }
  });

  it('maps inspection areas and maintenance categories accurately', () => {
    expect(mapInspectionAreaToMaintenanceCategory('WALLS_PAINT')).toBe(
      MaintenanceCategory.PAINTING,
    );
    expect(mapInspectionAreaToMaintenanceCategory('BATHROOM_PLUMBING')).toBe(
      MaintenanceCategory.PLUMBING,
    );
    expect(mapInspectionAreaToMaintenanceCategory('AIR_CONDITIONING')).toBe(
      MaintenanceCategory.AC,
    );
    expect(mapMaintenanceCategoryToExpenseCategory(MaintenanceCategory.CLEANING)).toBe(
      ExpenseCategory.CLEANING,
    );
    expect(mapMaintenanceCategoryToExpenseCategory(MaintenanceCategory.PLUMBING)).toBe(
      ExpenseCategory.REPAIRS,
    );
    expect(mapMaintenanceCategoryToExpenseCategory(MaintenanceCategory.OTHER)).toBe(
      ExpenseCategory.MAINTENANCE,
    );
  });
});
