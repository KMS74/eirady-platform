import {
  InspectionStatus,
  InspectionType,
  LeaseStatus,
  type InspectionStatus as InspectionStatusValue,
  type InspectionType as InspectionTypeValue,
  type LeaseStatus as LeaseStatusValue,
} from '@pms/shared';

export type InspectionPolicyResult =
  | { allowed: true }
  | { allowed: false; code: string; message: string };

/**
 * Pure policy evaluating whether a new inspection of `type` can be created on a lease.
 */
export function evaluateInspectionCreation(params: {
  leaseStatus: LeaseStatusValue;
  type: InspectionTypeValue;
  existingTypes: readonly InspectionTypeValue[];
}): InspectionPolicyResult {
  const { leaseStatus, type, existingTypes } = params;

  if (existingTypes.includes(type)) {
    return {
      allowed: false,
      code: 'INSPECTION_ALREADY_EXISTS',
      message:
        type === InspectionType.MOVE_IN
          ? 'A move-in inspection already exists for this lease'
          : 'A move-out inspection already exists for this lease',
    };
  }

  if (type === InspectionType.MOVE_OUT && leaseStatus === LeaseStatus.DRAFT) {
    return {
      allowed: false,
      code: 'MOVE_OUT_REQUIRES_NON_DRAFT_LEASE',
      message:
        'A move-out inspection can only be created on an active, expired, or terminated lease',
    };
  }

  return { allowed: true };
}

/**
 * Pure policy checking if an inspection can still be mutated (edited, items updated, photos changed, deleted).
 */
export function evaluateInspectionMutation(
  status: InspectionStatusValue,
): InspectionPolicyResult {
  if (status === InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_FINALIZED',
      message:
        'Finalized inspections are locked as permanent handover evidence and cannot be modified or deleted',
    };
  }
  return { allowed: true };
}

/**
 * Pure policy checking if a draft inspection can be finalized.
 */
export function evaluateInspectionFinalize(params: {
  status: InspectionStatusValue;
  itemsCount: number;
}): InspectionPolicyResult {
  if (params.status === InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_ALREADY_FINALIZED',
      message: 'This inspection is already finalized',
    };
  }

  if (params.itemsCount < 1) {
    return {
      allowed: false,
      code: 'INSPECTION_EMPTY_ITEMS',
      message:
        'At least one checklist item is required before finalizing an inspection',
    };
  }

  return { allowed: true };
}

/**
 * Pure policy checking whether a finalized inspection can be reopened for a reason-stamped correction.
 */
export function evaluateInspectionReopen(params: {
  status: InspectionStatusValue;
  postedDeductionsCount: number;
}): InspectionPolicyResult {
  if (params.status !== InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_NOT_FINALIZED',
      message: 'Only finalized inspections can be reopened for correction',
    };
  }

  if (params.postedDeductionsCount > 0) {
    return {
      allowed: false,
      code: 'INSPECTION_HAS_LINKED_DEDUCTION',
      message:
        'Cannot reopen an inspection linked to a posted deposit deduction; add a post-finalization addendum instead',
    };
  }

  return { allowed: true };
}

/**
 * Pure policy checking whether a post-finalization append-only addendum can be added.
 */
export function evaluateInspectionAddendum(
  status: InspectionStatusValue,
): InspectionPolicyResult {
  if (status !== InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_NOT_FINALIZED',
      message: 'Addendums can only be appended to finalized inspections',
    };
  }
  return { allowed: true };
}

/**
 * Pure policy checking whether an inspection can be hard-deleted.
 * Previously finalized inspections (reopened for correction) cannot be erased from audit history.
 */
export function evaluateInspectionDelete(params: {
  status: InspectionStatusValue;
  originalFinalizedAt: Date | null;
}): InspectionPolicyResult {
  if (params.status === InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_FINALIZED',
      message:
        'Finalized inspections are locked as permanent handover evidence and cannot be deleted',
    };
  }

  if (params.originalFinalizedAt !== null) {
    return {
      allowed: false,
      code: 'INSPECTION_PREVIOUSLY_FINALIZED',
      message:
        'Previously finalized inspections cannot be deleted; complete your correction and re-finalize instead',
    };
  }

  return { allowed: true };
}
