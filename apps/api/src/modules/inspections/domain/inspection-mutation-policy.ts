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
