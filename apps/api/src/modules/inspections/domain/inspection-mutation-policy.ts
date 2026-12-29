import {
  InspectionStatus,
  InspectionType,
  LeaseStatus,
  type InspectionStatus as InspectionStatusValue,
  type InspectionType as InspectionTypeValue,
  type LeaseStatus as LeaseStatusValue,
} from '@eirady/shared';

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

  if (type === InspectionType.PERIODIC) {
    if (leaseStatus !== LeaseStatus.ACTIVE) {
      return {
        allowed: false,
        code: 'PERIODIC_REQUIRES_ACTIVE_LEASE',
        message: 'Periodic inspections can only be created on an active lease',
      };
    }
    return { allowed: true };
  }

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
  tenantSignedAt?: Date | null;
}): InspectionPolicyResult {
  if (params.status !== InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_NOT_FINALIZED',
      message: 'Only finalized inspections can be reopened for correction',
    };
  }

  if (params.tenantSignedAt) {
    return {
      allowed: false,
      code: 'INSPECTION_TENANT_SIGNED',
      message:
        'Cannot reopen an inspection after the tenant has digitally signed it; add a post-finalization addendum instead',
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
 * Pure policy checking whether a public read-only/sign-off share link can be created.
 */
export function evaluateInspectionShare(
  status: InspectionStatusValue,
): InspectionPolicyResult {
  if (status !== InspectionStatus.FINALIZED) {
    return {
      allowed: false,
      code: 'INSPECTION_NOT_FINALIZED',
      message:
        'Finalize the inspection first before generating a tenant share link',
    };
  }
  return { allowed: true };
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_SIGNATURE_BYTES = 250 * 1024;
const MIN_SIGNATURE_BYTES = 64;

/**
 * Validates and decodes a PNG data URL from a signature canvas into a raw Buffer.
 */
export function parseSignaturePngDataUrl(
  dataUrl: string,
): { ok: true; buffer: Buffer } | { ok: false; message: string } {
  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) {
    return { ok: false, message: 'Signature must be a valid PNG image' };
  }
  const base64 = dataUrl.slice(prefix.length).trim();
  if (!base64 || !/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
    return { ok: false, message: 'Invalid signature image encoding' };
  }

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length < MIN_SIGNATURE_BYTES) {
    return { ok: false, message: 'Signature image is empty or too small' };
  }
  if (buffer.length > MAX_SIGNATURE_BYTES) {
    return {
      ok: false,
      message: 'Signature image exceeds maximum size of 250 KB',
    };
  }
  if (!buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    return { ok: false, message: 'Signature payload is not a valid PNG file' };
  }

  return { ok: true, buffer };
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
