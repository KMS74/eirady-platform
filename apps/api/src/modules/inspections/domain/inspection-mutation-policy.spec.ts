import { InspectionStatus, InspectionType, LeaseStatus } from '@eirady/shared';
import {
  evaluateInspectionAddendum,
  evaluateInspectionCreation,
  evaluateInspectionDelete,
  evaluateInspectionFinalize,
  evaluateInspectionMutation,
  evaluateInspectionReopen,
  evaluateInspectionShare,
  parseSignaturePngDataUrl,
} from './inspection-mutation-policy.js';

describe('inspection-mutation-policy', () => {
  describe('evaluateInspectionCreation', () => {
    it('allows MOVE_IN on DRAFT or ACTIVE lease when none exists yet', () => {
      expect(
        evaluateInspectionCreation({
          leaseStatus: LeaseStatus.DRAFT,
          type: InspectionType.MOVE_IN,
          existingTypes: [],
        }),
      ).toEqual({ allowed: true });

      expect(
        evaluateInspectionCreation({
          leaseStatus: LeaseStatus.ACTIVE,
          type: InspectionType.MOVE_IN,
          existingTypes: [],
        }),
      ).toEqual({ allowed: true });
    });

    it('blocks duplicate MOVE_IN or MOVE_OUT on the same lease', () => {
      const dupIn = evaluateInspectionCreation({
        leaseStatus: LeaseStatus.ACTIVE,
        type: InspectionType.MOVE_IN,
        existingTypes: [InspectionType.MOVE_IN],
      });
      expect(dupIn.allowed).toBe(false);
      if (!dupIn.allowed) expect(dupIn.code).toBe('INSPECTION_ALREADY_EXISTS');

      const dupOut = evaluateInspectionCreation({
        leaseStatus: LeaseStatus.TERMINATED,
        type: InspectionType.MOVE_OUT,
        existingTypes: [InspectionType.MOVE_IN, InspectionType.MOVE_OUT],
      });
      expect(dupOut.allowed).toBe(false);
      if (!dupOut.allowed) expect(dupOut.code).toBe('INSPECTION_ALREADY_EXISTS');
    });

    it('blocks MOVE_OUT on DRAFT leases, but allows it on ACTIVE, EXPIRED, and TERMINATED leases', () => {
      const draftRes = evaluateInspectionCreation({
        leaseStatus: LeaseStatus.DRAFT,
        type: InspectionType.MOVE_OUT,
        existingTypes: [InspectionType.MOVE_IN],
      });
      expect(draftRes.allowed).toBe(false);
      if (!draftRes.allowed) {
        expect(draftRes.code).toBe('MOVE_OUT_REQUIRES_NON_DRAFT_LEASE');
      }

      for (const status of [
        LeaseStatus.ACTIVE,
        LeaseStatus.EXPIRED,
        LeaseStatus.TERMINATED,
      ]) {
        expect(
          evaluateInspectionCreation({
            leaseStatus: status,
            type: InspectionType.MOVE_OUT,
            existingTypes: [InspectionType.MOVE_IN],
          }),
        ).toEqual({ allowed: true });
      }
    });

    it('allows unlimited PERIODIC inspections on ACTIVE leases and blocks them on non-ACTIVE leases', () => {
      expect(
        evaluateInspectionCreation({
          leaseStatus: LeaseStatus.ACTIVE,
          type: InspectionType.PERIODIC,
          existingTypes: [InspectionType.MOVE_IN, InspectionType.PERIODIC],
        }),
      ).toEqual({ allowed: true });

      for (const status of [
        LeaseStatus.DRAFT,
        LeaseStatus.EXPIRED,
        LeaseStatus.TERMINATED,
      ]) {
        const res = evaluateInspectionCreation({
          leaseStatus: status,
          type: InspectionType.PERIODIC,
          existingTypes: [],
        });
        expect(res.allowed).toBe(false);
        if (!res.allowed) {
          expect(res.code).toBe('PERIODIC_REQUIRES_ACTIVE_LEASE');
        }
      }
    });
  });

  describe('evaluateInspectionMutation & evaluateInspectionFinalize', () => {
    it('allows mutation on DRAFT and blocks mutation on FINALIZED', () => {
      expect(evaluateInspectionMutation(InspectionStatus.DRAFT)).toEqual({
        allowed: true,
      });

      const locked = evaluateInspectionMutation(InspectionStatus.FINALIZED);
      expect(locked.allowed).toBe(false);
      if (!locked.allowed) expect(locked.code).toBe('INSPECTION_FINALIZED');
    });

    it('requires at least 1 checklist item and DRAFT status to finalize', () => {
      expect(
        evaluateInspectionFinalize({
          status: InspectionStatus.DRAFT,
          itemsCount: 9,
        }),
      ).toEqual({ allowed: true });

      const empty = evaluateInspectionFinalize({
        status: InspectionStatus.DRAFT,
        itemsCount: 0,
      });
      expect(empty.allowed).toBe(false);
      if (!empty.allowed) expect(empty.code).toBe('INSPECTION_EMPTY_ITEMS');

      const alreadyFinal = evaluateInspectionFinalize({
        status: InspectionStatus.FINALIZED,
        itemsCount: 9,
      });
      expect(alreadyFinal.allowed).toBe(false);
      if (!alreadyFinal.allowed) {
        expect(alreadyFinal.code).toBe('INSPECTION_ALREADY_FINALIZED');
      }
    });
  });

  describe('evaluateInspectionReopen, evaluateInspectionAddendum & evaluateInspectionDelete', () => {
    it('allows reopening a FINALIZED inspection when no posted deposit deductions exist', () => {
      expect(
        evaluateInspectionReopen({
          status: InspectionStatus.FINALIZED,
          postedDeductionsCount: 0,
        }),
      ).toEqual({ allowed: true });

      const draftRes = evaluateInspectionReopen({
        status: InspectionStatus.DRAFT,
        postedDeductionsCount: 0,
      });
      expect(draftRes.allowed).toBe(false);
      if (!draftRes.allowed) expect(draftRes.code).toBe('INSPECTION_NOT_FINALIZED');

      const linkedRes = evaluateInspectionReopen({
        status: InspectionStatus.FINALIZED,
        postedDeductionsCount: 1,
      });
      expect(linkedRes.allowed).toBe(false);
      if (!linkedRes.allowed) {
        expect(linkedRes.code).toBe('INSPECTION_HAS_LINKED_DEDUCTION');
      }
    });

    it('allows addendums only on FINALIZED inspections', () => {
      expect(evaluateInspectionAddendum(InspectionStatus.FINALIZED)).toEqual({
        allowed: true,
      });
      const draftRes = evaluateInspectionAddendum(InspectionStatus.DRAFT);
      expect(draftRes.allowed).toBe(false);
      if (!draftRes.allowed) expect(draftRes.code).toBe('INSPECTION_NOT_FINALIZED');
    });

    it('blocks deleting finalized or previously finalized (reopened) inspections', () => {
      expect(
        evaluateInspectionDelete({
          status: InspectionStatus.DRAFT,
          originalFinalizedAt: null,
        }),
      ).toEqual({ allowed: true });

      const lockedRes = evaluateInspectionDelete({
        status: InspectionStatus.FINALIZED,
        originalFinalizedAt: new Date(),
      });
      expect(lockedRes.allowed).toBe(false);
      if (!lockedRes.allowed) expect(lockedRes.code).toBe('INSPECTION_FINALIZED');

      const reopenedRes = evaluateInspectionDelete({
        status: InspectionStatus.DRAFT,
        originalFinalizedAt: new Date(),
      });
      expect(reopenedRes.allowed).toBe(false);
      if (!reopenedRes.allowed) {
        expect(reopenedRes.code).toBe('INSPECTION_PREVIOUSLY_FINALIZED');
      }
    });

    it('blocks reopening once tenant has signed and validates share & signature PNG data URLs', () => {
      const signedRes = evaluateInspectionReopen({
        status: InspectionStatus.FINALIZED,
        postedDeductionsCount: 0,
        tenantSignedAt: new Date(),
      });
      expect(signedRes.allowed).toBe(false);
      if (!signedRes.allowed) expect(signedRes.code).toBe('INSPECTION_TENANT_SIGNED');

      expect(evaluateInspectionShare(InspectionStatus.FINALIZED)).toEqual({
        allowed: true,
      });
      const draftShare = evaluateInspectionShare(InspectionStatus.DRAFT);
      expect(draftShare.allowed).toBe(false);

      expect(parseSignaturePngDataUrl('data:image/jpeg;base64,abc').ok).toBe(false);
      const validPng =
        'data:image/png;base64,' +
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      const parsed = parseSignaturePngDataUrl(validPng);
      expect(parsed.ok).toBe(true);
    });
  });
});
