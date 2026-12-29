import type {
  AuditAction,
  LeaseStatus,
  RentScheduleSnapshotDto,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';

export interface CurrentRentScheduleState {
  dueDateIso: string;
  amountDue: string;
  notes: string | null;
  isVoided: boolean;
  voidReason: string | null;
  periodStartIso: string;
}

export interface RollbackContext {
  validAllocatedAmount: Decimal.Value;
  leaseStatus: LeaseStatus;
  leaseTerminatedAtIso: string | null;
}

export interface ResolvedRollbackTarget {
  dueDateIso: string;
  amountDue: string;
  notes: string | null;
  isVoided: boolean;
  voidReason: string | null;
}

export type RollbackBlockCode =
  | 'UNSUPPORTED_ENTRY'
  | 'NO_CHANGES'
  | 'SCHEDULE_VOIDED'
  | 'LEASE_TERMINATED'
  | 'LEASE_NOT_ACTIVE'
  | 'HAS_ALLOCATIONS'
  | 'BELOW_ALLOCATED';

export type RollbackEvaluationResult =
  | { allowed: true; target: ResolvedRollbackTarget }
  | { allowed: false; code: RollbackBlockCode; message: string };

const REVERSIBLE_ACTIONS = new Set<string>(['UPDATE', 'ARCHIVE', 'REVERSE']);

export function extractScheduleSnapshot(
  raw: unknown,
): RentScheduleSnapshotDto | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const snapshot: RentScheduleSnapshotDto = {};
  let hasField = false;

  if (typeof obj.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dueDate)) {
    snapshot.dueDate = obj.dueDate;
    hasField = true;
  }

  if (typeof obj.amountDue === 'string' || typeof obj.amountDue === 'number') {
    const parsed = new Decimal(obj.amountDue);
    if (parsed.isFinite() && parsed.gt(0)) {
      snapshot.amountDue = parsed.toFixed(2);
      hasField = true;
    }
  }

  if (obj.notes === null || typeof obj.notes === 'string') {
    snapshot.notes = obj.notes;
    hasField = true;
  }

  if (typeof obj.isVoided === 'boolean') {
    snapshot.isVoided = obj.isVoided;
    hasField = true;
  }

  if (obj.voidReason === null || typeof obj.voidReason === 'string') {
    snapshot.voidReason = obj.voidReason;
    hasField = true;
  }

  return hasField ? snapshot : null;
}

export function evaluateScheduleRollback(params: {
  current: CurrentRentScheduleState;
  entryAction: AuditAction | string;
  beforeSnapshot: RentScheduleSnapshotDto | null;
  context: RollbackContext;
}): RollbackEvaluationResult {
  const { current, entryAction, beforeSnapshot, context } = params;

  if (!REVERSIBLE_ACTIONS.has(entryAction) || !beforeSnapshot) {
    return {
      allowed: false,
      code: 'UNSUPPORTED_ENTRY',
      message: 'This audit entry cannot be rolled back',
    };
  }

  const nextDueDateIso = beforeSnapshot.dueDate ?? current.dueDateIso;
  const nextAmountDue = new Decimal(
    beforeSnapshot.amountDue ?? current.amountDue,
  ).toFixed(2);
  const nextNotes =
    beforeSnapshot.notes !== undefined ? beforeSnapshot.notes : current.notes;
  const nextIsVoided =
    beforeSnapshot.isVoided !== undefined
      ? beforeSnapshot.isVoided
      : current.isVoided;
  const nextVoidReason = nextIsVoided
    ? (beforeSnapshot.voidReason ?? current.voidReason)
    : null;

  const currentAmountNorm = new Decimal(current.amountDue).toFixed(2);
  const isUnchanged =
    nextDueDateIso === current.dueDateIso &&
    nextAmountDue === currentAmountNorm &&
    nextNotes === current.notes &&
    nextIsVoided === current.isVoided;

  if (isUnchanged) {
    return {
      allowed: false,
      code: 'NO_CHANGES',
      message: 'Rent schedule already matches this revision',
    };
  }

  // If schedule is currently voided and this rollback does not un-void it, block
  if (current.isVoided && nextIsVoided) {
    return {
      allowed: false,
      code: 'SCHEDULE_VOIDED',
      message:
        'Cannot roll back edits on a voided rent schedule; restore it first',
    };
  }

  // Business validations when restoring a voided schedule
  if (current.isVoided && !nextIsVoided) {
    if (
      context.leaseStatus === 'TERMINATED' &&
      context.leaseTerminatedAtIso &&
      current.periodStartIso > context.leaseTerminatedAtIso
    ) {
      return {
        allowed: false,
        code: 'LEASE_TERMINATED',
        message:
          'Cannot restore a rent schedule that was voided due to early lease termination',
      };
    }

    if (context.leaseStatus === 'DRAFT') {
      return {
        allowed: false,
        code: 'LEASE_NOT_ACTIVE',
        message: 'Cannot restore a rent schedule on a draft lease',
      };
    }
  }

  const validAllocated = new Decimal(context.validAllocatedAmount);

  // Business validation when re-voiding (e.g., rolling back an un-void)
  if (!current.isVoided && nextIsVoided && validAllocated.gt(0)) {
    return {
      allowed: false,
      code: 'HAS_ALLOCATIONS',
      message:
        'Cannot void a rent schedule that has active payment allocations',
    };
  }

  // Business validation: cannot roll back amountDue below allocated payments
  const nextAmountDec = new Decimal(nextAmountDue);
  if (nextAmountDec.lt(validAllocated)) {
    return {
      allowed: false,
      code: 'BELOW_ALLOCATED',
      message: `Cannot roll back amountDue (${nextAmountDue}) below already allocated amount (${validAllocated.toFixed(2)})`,
    };
  }

  return {
    allowed: true,
    target: {
      dueDateIso: nextDueDateIso,
      amountDue: nextAmountDue,
      notes: nextNotes,
      isVoided: nextIsVoided,
      voidReason: nextVoidReason,
    },
  };
}
