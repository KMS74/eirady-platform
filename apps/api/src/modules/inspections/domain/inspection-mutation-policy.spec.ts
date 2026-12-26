import { InspectionStatus, InspectionType, LeaseStatus } from '@pms/shared';
import {
  evaluateInspectionCreation,
  evaluateInspectionFinalize,
  evaluateInspectionMutation,
} from './inspection-mutation-policy';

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
});
