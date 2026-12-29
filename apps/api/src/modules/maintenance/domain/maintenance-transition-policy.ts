import {
  CostBearer,
  MaintenanceStatus,
  type CostBearer as CostBearerValue,
  type MaintenanceStatus as MaintenanceStatusValue,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';

export type MaintenancePolicyResult =
  | { allowed: true }
  | { allowed: false; code: string; message: string };

const TERMINAL_STATUSES: readonly MaintenanceStatusValue[] = [
  MaintenanceStatus.RESOLVED,
  MaintenanceStatus.CANCELED,
];

export function isTerminalMaintenanceStatus(
  status: MaintenanceStatusValue,
): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/**
 * Validates editing non-terminal ticket details.
 */
export function evaluateMaintenanceMutation(
  status: MaintenanceStatusValue,
): MaintenancePolicyResult {
  if (isTerminalMaintenanceStatus(status)) {
    return {
      allowed: false,
      code: 'MAINTENANCE_TERMINAL_STATUS',
      message:
        'Resolved or canceled maintenance tickets are closed and cannot be modified; open a follow-up ticket instead',
    };
  }
  return { allowed: true };
}

/**
 * Validates status transitions via POST /maintenance/:id/status (OPEN <-> IN_PROGRESS or -> CANCELED).
 * Note: Transitioning to RESOLVED must go through POST /maintenance/:id/resolve so cost settlement is enforced.
 */
export function evaluateMaintenanceStatusTransition(params: {
  from: MaintenanceStatusValue;
  to: MaintenanceStatusValue;
}): MaintenancePolicyResult {
  const { from, to } = params;
  if (isTerminalMaintenanceStatus(from)) {
    return {
      allowed: false,
      code: 'MAINTENANCE_TERMINAL_STATUS',
      message:
        'Resolved or canceled maintenance tickets cannot change status; open a follow-up ticket instead',
    };
  }

  if (to === MaintenanceStatus.RESOLVED) {
    return {
      allowed: false,
      code: 'USE_RESOLVE_ENDPOINT',
      message: 'Use the resolve action to close a maintenance ticket with settlement details',
    };
  }

  if (from === to) {
    return {
      allowed: false,
      code: 'MAINTENANCE_SAME_STATUS',
      message: `Maintenance ticket is already in ${from} status`,
    };
  }

  const allowedTargets: readonly MaintenanceStatusValue[] =
    from === MaintenanceStatus.OPEN
      ? [MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.CANCELED]
      : [MaintenanceStatus.OPEN, MaintenanceStatus.CANCELED];

  if (!allowedTargets.includes(to)) {
    return {
      allowed: false,
      code: 'MAINTENANCE_INVALID_TRANSITION',
      message: `Cannot transition maintenance ticket from ${from} to ${to}`,
    };
  }

  return { allowed: true };
}

/**
 * Validates deleting a maintenance ticket (OPEN only, with zero linked financial records).
 */
export function evaluateMaintenanceDelete(params: {
  status: MaintenanceStatusValue;
  hasExpense: boolean;
  hasDepositDeduction: boolean;
}): MaintenancePolicyResult {
  if (params.hasExpense || params.hasDepositDeduction) {
    return {
      allowed: false,
      code: 'MAINTENANCE_HAS_FINANCIAL_RECORDS',
      message:
        'Cannot delete a maintenance ticket linked to an expense or deposit deduction',
    };
  }
  if (params.status !== MaintenanceStatus.OPEN) {
    return {
      allowed: false,
      code: 'MAINTENANCE_DELETE_OPEN_ONLY',
      message:
        'Only OPEN maintenance tickets can be deleted; cancel an in-progress ticket instead',
    };
  }
  return { allowed: true };
}

/**
 * Validates resolution payload and financial settlement splits (OWNER / TENANT / SHARED / UNDECIDED).
 */
export function evaluateMaintenanceResolution(params: {
  status: MaintenanceStatusValue;
  costBearer: CostBearerValue;
  actualCost: number | null;
  expenseAmount: number | null;
  deductAmount: number | null;
  hasLease: boolean;
}): MaintenancePolicyResult {
  if (isTerminalMaintenanceStatus(params.status)) {
    return {
      allowed: false,
      code: 'MAINTENANCE_TERMINAL_STATUS',
      message: 'This maintenance ticket is already closed',
    };
  }

  if (params.deductAmount !== null && params.deductAmount > 0 && !params.hasLease) {
    return {
      allowed: false,
      code: 'MAINTENANCE_DEDUCTION_REQUIRES_LEASE',
      message:
        'Cannot deduct maintenance cost from a security deposit because this ticket is not linked to a lease',
    };
  }

  if (
    params.expenseAmount !== null &&
    params.expenseAmount > 0 &&
    params.costBearer === CostBearer.TENANT
  ) {
    return {
      allowed: false,
      code: 'EXPENSE_INCOMPATIBLE_WITH_TENANT_BEARER',
      message:
        'Owner expense cannot be recorded when cost bearer is TENANT; use SHARED if both owner and tenant pay a share',
    };
  }

  if (
    params.deductAmount !== null &&
    params.deductAmount > 0 &&
    params.costBearer === CostBearer.OWNER
  ) {
    return {
      allowed: false,
      code: 'DEDUCTION_INCOMPATIBLE_WITH_OWNER_BEARER',
      message:
        'Deposit deduction cannot be recorded when cost bearer is OWNER; use TENANT or SHARED instead',
    };
  }

  // If actualCost is provided and both expense + deduction are created, their sum must not exceed actualCost
  if (
    params.actualCost !== null &&
    params.expenseAmount !== null &&
    params.deductAmount !== null
  ) {
    const sum = new Decimal(params.expenseAmount).plus(
      new Decimal(params.deductAmount),
    );
    const actual = new Decimal(params.actualCost);
    if (sum.gt(actual)) {
      return {
        allowed: false,
        code: 'SPLIT_EXCEEDS_ACTUAL_COST',
        message: `Combined owner expense and tenant deposit deduction (${sum.toFixed(2)}) cannot exceed actual maintenance cost (${actual.toFixed(2)})`,
      };
    }
  }

  return { allowed: true };
}
