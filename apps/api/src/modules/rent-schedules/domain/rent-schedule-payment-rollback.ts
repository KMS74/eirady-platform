import type { RentSchedulePaymentRollbackMode } from '@eirady/shared';
import { Decimal } from 'decimal.js';

export interface ActiveScheduleAllocationInput {
  allocationId: string;
  paymentId: string;
  rentScheduleId: string;
  amount: Decimal.Value;
}

export type PaymentRollbackBlockCode =
  | 'SCHEDULE_VOIDED'
  | 'NO_ACTIVE_ALLOCATIONS'
  | 'INVALID_ALLOCATION_IDS';

export interface PaymentRollbackPlan {
  mode: RentSchedulePaymentRollbackMode;
  targetScheduleId: string;
  /** Allocations directly on the target rent schedule being reversed */
  targetAllocationIds: string[];
  /** All allocations being marked isReversed = true (includes sibling schedules in REVERSE_PAYMENT mode) */
  allAffectedAllocationIds: string[];
  /** Unique payment IDs involved in the rollback */
  targetPaymentIds: string[];
  /** Unique rent schedule IDs impacted (always includes targetScheduleId) */
  affectedScheduleIds: string[];
  /** Total amount removed from the target rent schedule */
  rolledBackScheduleAmount: Decimal;
  /** Per-payment breakdown of amount unallocated from this schedule */
  perPaymentUnallocatedAmounts: Record<string, Decimal>;
}

export type PaymentRollbackEvaluationResult =
  | { allowed: true; plan: PaymentRollbackPlan }
  | { allowed: false; code: PaymentRollbackBlockCode; message: string };

/**
 * Pure domain planner for rolling back payment allocations on a Paid or Partially Paid
 * rent schedule. Validates business invariants and computes exact allocations, payments,
 * and cross-schedule impact prior to database mutations.
 */
export function planSchedulePaymentRollback(params: {
  targetScheduleId: string;
  isVoided: boolean;
  mode: RentSchedulePaymentRollbackMode;
  /** Active allocations on the target schedule (isReversed = false && payment.status = POSTED) */
  scheduleActiveAllocations: ActiveScheduleAllocationInput[];
  /** All active allocations across the lease belonging to the same payments (including target schedule's) */
  allPaymentActiveAllocations: ActiveScheduleAllocationInput[];
  /** Optional subset of allocationIds on the target schedule to roll back; defaults to all */
  requestedAllocationIds?: string[];
}): PaymentRollbackEvaluationResult {
  const {
    targetScheduleId,
    isVoided,
    mode,
    scheduleActiveAllocations,
    allPaymentActiveAllocations,
    requestedAllocationIds,
  } = params;

  if (isVoided) {
    return {
      allowed: false,
      code: 'SCHEDULE_VOIDED',
      message: 'Cannot roll back payments on a voided rent schedule',
    };
  }

  if (scheduleActiveAllocations.length === 0) {
    return {
      allowed: false,
      code: 'NO_ACTIVE_ALLOCATIONS',
      message: 'This rent schedule has no active payment allocations to roll back',
    };
  }

  const activeById = new Map<string, ActiveScheduleAllocationInput>();
  for (const alloc of scheduleActiveAllocations) {
    activeById.set(alloc.allocationId, alloc);
  }

  let selectedAllocations: ActiveScheduleAllocationInput[];

  if (requestedAllocationIds !== undefined) {
    const uniqueRequested = Array.from(new Set(requestedAllocationIds));
    if (uniqueRequested.length === 0) {
      return {
        allowed: false,
        code: 'INVALID_ALLOCATION_IDS',
        message: 'At least one active payment allocation must be selected',
      };
    }

    const missing = uniqueRequested.filter((id) => !activeById.has(id));
    if (missing.length > 0) {
      return {
        allowed: false,
        code: 'INVALID_ALLOCATION_IDS',
        message:
          'One or more selected payment allocations are invalid or already reversed',
      };
    }

    selectedAllocations = uniqueRequested.map((id) => activeById.get(id)!);
  } else {
    selectedAllocations = [...scheduleActiveAllocations];
  }

  const targetAllocationIds = selectedAllocations.map((a) => a.allocationId);
  const targetPaymentIdSet = new Set(
    selectedAllocations.map((a) => a.paymentId),
  );
  const targetPaymentIds = Array.from(targetPaymentIdSet).sort();

  let rolledBackScheduleAmount = new Decimal(0);
  const perPaymentUnallocatedAmounts: Record<string, Decimal> = {};

  for (const alloc of selectedAllocations) {
    const amt = new Decimal(alloc.amount);
    rolledBackScheduleAmount = rolledBackScheduleAmount.plus(amt);
    perPaymentUnallocatedAmounts[alloc.paymentId] = (
      perPaymentUnallocatedAmounts[alloc.paymentId] ?? new Decimal(0)
    ).plus(amt);
  }

  let allAffectedAllocationIds: string[];
  const affectedScheduleIdSet = new Set<string>([targetScheduleId]);

  if (mode === 'REVERSE_PAYMENT') {
    const affectedAllocs = allPaymentActiveAllocations.filter((a) =>
      targetPaymentIdSet.has(a.paymentId),
    );
    const affectedAllocIdSet = new Set<string>(targetAllocationIds);
    for (const a of affectedAllocs) {
      affectedAllocIdSet.add(a.allocationId);
      affectedScheduleIdSet.add(a.rentScheduleId);
    }
    allAffectedAllocationIds = Array.from(affectedAllocIdSet);
  } else {
    allAffectedAllocationIds = [...targetAllocationIds];
  }

  return {
    allowed: true,
    plan: {
      mode,
      targetScheduleId,
      targetAllocationIds,
      allAffectedAllocationIds,
      targetPaymentIds,
      affectedScheduleIds: Array.from(affectedScheduleIdSet),
      rolledBackScheduleAmount,
      perPaymentUnallocatedAmounts,
    },
  };
}

