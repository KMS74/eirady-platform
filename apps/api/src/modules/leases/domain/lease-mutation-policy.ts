import type {
  LeaseEditMode,
  LeaseStatus,
  RentEscalationType,
  RentRoundingMode,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';
import type { MonthlyScheduleSpec } from '@/modules/rent-schedules/domain/rent-schedule-engine.js';

export interface LeaseActivityDeps {
  /** Payments of any status (POSTED or REVERSED) linked to this lease */
  paymentsCount: number;
  /** Deposit transactions of any status linked to this lease */
  depositTransactionsCount: number;
  /** Rent amendments recorded on this lease */
  rentAmendmentsCount: number;
  /** Audit log entries on this lease's rent schedules (manual edits, voids, rollbacks) */
  scheduleAuditEntriesCount: number;
  /** Total rent schedules currently attached to this lease */
  scheduleCount: number;
  /** Currently held security deposit balance (as fixed-2 string) */
  heldDepositBalance: string;
  /** Finalized move-in/move-out inspections linked to this lease */
  finalizedInspectionsCount?: number;
}

export type LeaseDeletionBlockCode =
  | 'HISTORICAL_LEASE'
  | 'HAS_PAYMENTS'
  | 'HAS_DEPOSITS'
  | 'HAS_AMENDMENTS'
  | 'HAS_SCHEDULE_EDITS'
  | 'HAS_FINALIZED_INSPECTIONS';

export type LeaseDeletionEvaluation =
  | { allowed: true }
  | { allowed: false; code: LeaseDeletionBlockCode; message: string };

export function evaluateLeaseDeletion(
  status: LeaseStatus,
  deps: LeaseActivityDeps,
): LeaseDeletionEvaluation {
  if (status === 'EXPIRED' || status === 'TERMINATED') {
    return {
      allowed: false,
      code: 'HISTORICAL_LEASE',
      message:
        'Cannot delete an expired or terminated lease. Historical leases must be preserved for financial audit records.',
    };
  }

  if (deps.paymentsCount > 0) {
    return {
      allowed: false,
      code: 'HAS_PAYMENTS',
      message:
        status === 'ACTIVE'
          ? 'Cannot delete an active lease that has payment records attached. Use early termination instead.'
          : 'Cannot delete a draft lease that has payment records attached.',
    };
  }

  if (deps.depositTransactionsCount > 0) {
    return {
      allowed: false,
      code: 'HAS_DEPOSITS',
      message:
        status === 'ACTIVE'
          ? 'Cannot delete an active lease that has security deposit transactions attached. Use early termination instead.'
          : 'Cannot delete a draft lease that has security deposit transactions attached.',
    };
  }

  if (status === 'ACTIVE') {
    if (deps.rentAmendmentsCount > 0) {
      return {
        allowed: false,
        code: 'HAS_AMENDMENTS',
        message:
          'Cannot delete an active lease that has rent amendments. Use early termination instead.',
      };
    }

    if (deps.scheduleAuditEntriesCount > 0) {
      return {
        allowed: false,
        code: 'HAS_SCHEDULE_EDITS',
        message:
          'Cannot delete an active lease whose rent schedules have manual edits or voids. Use early termination instead.',
      };
    }
  }

  if ((deps.finalizedInspectionsCount ?? 0) > 0) {
    return {
      allowed: false,
      code: 'HAS_FINALIZED_INSPECTIONS',
      message:
        'Cannot delete a lease that has finalized unit handover inspections attached. Historical inspection evidence must be preserved.',
    };
  }

  return { allowed: true };
}

export interface LeaseEditCapabilities {
  editMode: LeaseEditMode;
  termsLockedReason: string | null;
  canChangeTenant: boolean;
}

export function resolveLeaseEditMode(
  status: LeaseStatus,
  deps: LeaseActivityDeps,
): LeaseEditCapabilities {
  if (status === 'EXPIRED' || status === 'TERMINATED') {
    return {
      editMode: 'NOTES_ONLY',
      termsLockedReason:
        'Expired or terminated leases are historical records; only notes and contract attachment can be updated.',
      canChangeTenant: false,
    };
  }

  if (status === 'DRAFT') {
    return {
      editMode: 'FULL_DRAFT',
      termsLockedReason: null,
      canChangeTenant: deps.depositTransactionsCount === 0,
    };
  }

  // ACTIVE
  if (deps.paymentsCount > 0) {
    return {
      editMode: 'EXTEND_ONLY',
      termsLockedReason:
        'Contractual terms are locked because payments have been recorded on this lease. You can still extend the end date or use Amend Rent / Terminate.',
      canChangeTenant: false,
    };
  }

  if (deps.rentAmendmentsCount > 0) {
    return {
      editMode: 'EXTEND_ONLY',
      termsLockedReason:
        'Contractual terms are locked because rent amendments have been recorded on this lease. You can still extend the end date or record a new Rent Amendment.',
      canChangeTenant: false,
    };
  }

  if (deps.scheduleAuditEntriesCount > 0) {
    return {
      editMode: 'EXTEND_ONLY',
      termsLockedReason:
        'Contractual terms are locked because rent schedules have manual edits or voids. You can still extend the end date or edit individual schedules.',
      canChangeTenant: false,
    };
  }

  return {
    editMode: 'FULL_ACTIVE',
    termsLockedReason: null,
    canChangeTenant: deps.depositTransactionsCount === 0,
  };
}

export interface LeaseChangeSet {
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  startDate?: string;
  endDate?: string;
  monthlyRent?: number;
  dueDay?: number;
  securityDeposit?: number;
  escalationType?: RentEscalationType;
  escalationValue?: number | null;
  escalationIntervalMonths?: number;
  escalationRounding?: RentRoundingMode;
  contractAttachmentId?: string | null;
  notes?: string | null;
}

export type LeaseUpdateKind =
  | 'NOTES_ONLY'
  | 'DRAFT_EDIT'
  | 'ACTIVE_TERM_CORRECTION'
  | 'ACTIVE_EXTENSION';

export type LeaseUpdateBlockCode =
  | 'HISTORICAL_LEASE'
  | 'UNIT_LOCKED'
  | 'TERMS_LOCKED'
  | 'END_DATE_SHORTEN_LOCKED'
  | 'TENANT_LOCKED_BY_DEPOSITS'
  | 'DEPOSIT_BELOW_HELD'
  | 'REASON_REQUIRED';

export type LeaseUpdateClassification =
  | { allowed: true; kind: LeaseUpdateKind }
  | { allowed: false; code: LeaseUpdateBlockCode; message: string };

export function classifyLeaseUpdate(params: {
  status: LeaseStatus;
  current: { endDateIso: string };
  changes: LeaseChangeSet;
  deps: LeaseActivityDeps;
  reason?: string;
}): LeaseUpdateClassification {
  const { status, current, changes, deps, reason } = params;

  const hasUnitChange =
    changes.propertyId !== undefined || changes.unitId !== undefined;
  const hasEscalationChange =
    changes.escalationType !== undefined ||
    changes.escalationValue !== undefined ||
    changes.escalationIntervalMonths !== undefined ||
    changes.escalationRounding !== undefined;
  const hasNonEndDateTermChange =
    changes.tenantId !== undefined ||
    changes.startDate !== undefined ||
    changes.monthlyRent !== undefined ||
    changes.dueDay !== undefined ||
    changes.securityDeposit !== undefined ||
    hasEscalationChange;
  const hasEndDateChange = changes.endDate !== undefined;
  const hasAnyContractMutation =
    hasUnitChange || hasNonEndDateTermChange || hasEndDateChange;

  if (!hasAnyContractMutation) {
    return { allowed: true, kind: 'NOTES_ONLY' };
  }

  if (status === 'EXPIRED' || status === 'TERMINATED') {
    return {
      allowed: false,
      code: 'HISTORICAL_LEASE',
      message:
        'Contractual terms cannot be modified on an expired or terminated lease. Only notes and contract attachment can be updated.',
    };
  }

  if (status === 'DRAFT') {
    if (changes.tenantId !== undefined && deps.depositTransactionsCount > 0) {
      return {
        allowed: false,
        code: 'TENANT_LOCKED_BY_DEPOSITS',
        message:
          'Cannot change the tenant on a lease that already has security deposit transactions.',
      };
    }

    if (changes.securityDeposit !== undefined) {
      const nextDep = new Decimal(changes.securityDeposit);
      const heldDep = new Decimal(deps.heldDepositBalance);
      if (nextDep.lt(heldDep)) {
        return {
          allowed: false,
          code: 'DEPOSIT_BELOW_HELD',
          message: `Agreed security deposit (${nextDep.toFixed(2)}) cannot be less than the currently held deposit balance (${heldDep.toFixed(2)})`,
        };
      }
    }

    return { allowed: true, kind: 'DRAFT_EDIT' };
  }

  // ACTIVE lease
  if (hasUnitChange) {
    return {
      allowed: false,
      code: 'UNIT_LOCKED',
      message: 'Property and unit cannot be changed on an active lease.',
    };
  }

  const trimmedReason = reason?.trim() ?? '';

  // Pure extension (endDate moved later, no other contractual term changed)
  if (
    hasEndDateChange &&
    !hasNonEndDateTermChange &&
    changes.endDate! > current.endDateIso
  ) {
    if (trimmedReason.length < 3) {
      return {
        allowed: false,
        code: 'REASON_REQUIRED',
        message:
          'An audit reason (at least 3 characters) is required when extending an active lease.',
      };
    }
    return { allowed: true, kind: 'ACTIVE_EXTENSION' };
  }

  const capabilities = resolveLeaseEditMode(status, deps);

  if (capabilities.editMode !== 'FULL_ACTIVE') {
    if (
      hasEndDateChange &&
      !hasNonEndDateTermChange &&
      changes.endDate! < current.endDateIso
    ) {
      return {
        allowed: false,
        code: 'END_DATE_SHORTEN_LOCKED',
        message:
          'Cannot shorten the end date on an active lease with financial activity. Use the Early Termination workflow instead.',
      };
    }

    return {
      allowed: false,
      code: 'TERMS_LOCKED',
      message:
        capabilities.termsLockedReason ??
        'Contractual terms cannot be overwritten directly on this active lease.',
    };
  }

  if (changes.tenantId !== undefined && deps.depositTransactionsCount > 0) {
    return {
      allowed: false,
      code: 'TENANT_LOCKED_BY_DEPOSITS',
      message:
        'Cannot change the tenant on a lease that already has security deposit transactions.',
    };
  }

  if (changes.securityDeposit !== undefined) {
    const nextDep = new Decimal(changes.securityDeposit);
    const heldDep = new Decimal(deps.heldDepositBalance);
    if (nextDep.lt(heldDep)) {
      return {
        allowed: false,
        code: 'DEPOSIT_BELOW_HELD',
        message: `Agreed security deposit (${nextDep.toFixed(2)}) cannot be less than the currently held deposit balance (${heldDep.toFixed(2)})`,
      };
    }
  }

  if (trimmedReason.length < 3) {
    return {
      allowed: false,
      code: 'REASON_REQUIRED',
      message:
        'An audit reason (at least 3 characters) is required when modifying contractual terms on an active lease.',
    };
  }

  return { allowed: true, kind: 'ACTIVE_TERM_CORRECTION' };
}

export interface ExistingScheduleForExtension {
  id: string;
  periodStartIso: string;
  periodEndIso: string;
  dueDateIso: string;
}

export interface ScheduleStretchUpdate {
  id: string;
  periodEnd: Date;
  dueDate?: Date;
}

/**
 * When an active lease's endDate is extended, the previously final schedule may have been
 * truncated to the old endDate. This pure planner identifies any such schedule and stretches
 * its periodEnd (and dueDate only if it had not been manually customized) to match the new spec.
 */
export function planEndDateExtension(params: {
  existingSchedules: ExistingScheduleForExtension[];
  oldSpecs: MonthlyScheduleSpec[];
  newSpecs: MonthlyScheduleSpec[];
}): { stretchUpdates: ScheduleStretchUpdate[] } {
  const { existingSchedules, oldSpecs, newSpecs } = params;

  const oldSpecByStart = new Map(oldSpecs.map((s) => [s.periodStartIso, s]));
  const newSpecByStart = new Map(newSpecs.map((s) => [s.periodStartIso, s]));

  const stretchUpdates: ScheduleStretchUpdate[] = [];

  for (const sched of existingSchedules) {
    const oldSpec = oldSpecByStart.get(sched.periodStartIso);
    const newSpec = newSpecByStart.get(sched.periodStartIso);
    if (!oldSpec || !newSpec) {
      continue;
    }

    if (
      sched.periodEndIso === oldSpec.periodEndIso &&
      newSpec.periodEndIso > sched.periodEndIso
    ) {
      const update: ScheduleStretchUpdate = {
        id: sched.id,
        periodEnd: newSpec.periodEnd,
      };

      // Only adjust dueDate if it wasn't manually edited away from the original generated dueDate
      if (
        sched.dueDateIso === oldSpec.dueDateIso &&
        newSpec.dueDateIso !== sched.dueDateIso
      ) {
        update.dueDate = newSpec.dueDate;
      }

      stretchUpdates.push(update);
    }
  }

  return { stretchUpdates };
}
