export interface UnitDeletionDependencies {
  activeLeasesCount: number;
  draftLeasesCount: number;
  historicalLeasesCount: number;
  rentSchedulesCount: number;
  expensesCount: number;
}

export type UnitDeletionBlockCode =
  | 'ACTIVE_LEASE'
  | 'DRAFT_LEASE'
  | 'HISTORICAL_LEASES'
  | 'LINKED_EXPENSES';

export type UnitDeletionCheckResult =
  | { allowed: true }
  | { allowed: false; code: UnitDeletionBlockCode; message: string };

export function evaluateUnitDeletionEligibility(
  deps: UnitDeletionDependencies,
): UnitDeletionCheckResult {
  if (deps.activeLeasesCount > 0) {
    return {
      allowed: false,
      code: 'ACTIVE_LEASE',
      message:
        'Cannot delete a unit that has an active lease. Terminate or expire the lease and archive the unit instead.',
    };
  }

  if (deps.draftLeasesCount > 0) {
    return {
      allowed: false,
      code: 'DRAFT_LEASE',
      message: 'Cannot delete a unit that has draft leases linked to it.',
    };
  }

  if (deps.historicalLeasesCount > 0 || deps.rentSchedulesCount > 0) {
    return {
      allowed: false,
      code: 'HISTORICAL_LEASES',
      message:
        'Cannot delete a unit with historical lease or rent schedule records. Archive the unit instead to preserve the financial ledger.',
    };
  }

  if (deps.expensesCount > 0) {
    return {
      allowed: false,
      code: 'LINKED_EXPENSES',
      message:
        'Cannot delete a unit that has linked expense records. Archive the unit instead to preserve the financial ledger.',
    };
  }

  return { allowed: true };
}
