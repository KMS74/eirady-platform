import { buildMonthlyScheduleSpecs } from '@/modules/rent-schedules/domain/rent-schedule-engine.js';
import {
  classifyLeaseUpdate,
  evaluateLeaseDeletion,
  planEndDateExtension,
  resolveLeaseEditMode,
  type LeaseActivityDeps,
} from './lease-mutation-policy.js';

function makeDeps(
  overrides: Partial<LeaseActivityDeps> = {},
): LeaseActivityDeps {
  return {
    paymentsCount: 0,
    depositTransactionsCount: 0,
    rentAmendmentsCount: 0,
    scheduleAuditEntriesCount: 0,
    scheduleCount: 12,
    heldDepositBalance: '0.00',
    ...overrides,
  };
}

describe('evaluateLeaseDeletion', () => {
  it('allows deleting a clean DRAFT lease', () => {
    expect(evaluateLeaseDeletion('DRAFT', makeDeps({ scheduleCount: 0 }))).toEqual({
      allowed: true,
    });
  });

  it('blocks deleting a DRAFT lease with payments or deposits', () => {
    const withPay = evaluateLeaseDeletion('DRAFT', makeDeps({ paymentsCount: 1 }));
    expect(withPay.allowed).toBe(false);
    if (!withPay.allowed) expect(withPay.code).toBe('HAS_PAYMENTS');

    const withDep = evaluateLeaseDeletion(
      'DRAFT',
      makeDeps({ depositTransactionsCount: 1 }),
    );
    expect(withDep.allowed).toBe(false);
    if (!withDep.allowed) expect(withDep.code).toBe('HAS_DEPOSITS');
  });

  it('allows deleting an ACTIVE lease with zero financial activity', () => {
    expect(evaluateLeaseDeletion('ACTIVE', makeDeps())).toEqual({
      allowed: true,
    });
  });

  it('blocks deleting an ACTIVE lease with payments, deposits, amendments, or schedule edits', () => {
    for (const [patch, expectedCode] of [
      [{ paymentsCount: 1 }, 'HAS_PAYMENTS'],
      [{ depositTransactionsCount: 1 }, 'HAS_DEPOSITS'],
      [{ rentAmendmentsCount: 1 }, 'HAS_AMENDMENTS'],
      [{ scheduleAuditEntriesCount: 1 }, 'HAS_SCHEDULE_EDITS'],
      [{ finalizedInspectionsCount: 1 }, 'HAS_FINALIZED_INSPECTIONS'],
    ] as const) {
      const res = evaluateLeaseDeletion('ACTIVE', makeDeps(patch));
      expect(res.allowed).toBe(false);
      if (!res.allowed) expect(res.code).toBe(expectedCode);
    }
  });

  it('blocks deleting EXPIRED or TERMINATED leases', () => {
    for (const status of ['EXPIRED', 'TERMINATED'] as const) {
      const res = evaluateLeaseDeletion(status, makeDeps());
      expect(res.allowed).toBe(false);
      if (!res.allowed) expect(res.code).toBe('HISTORICAL_LEASE');
    }
  });
});

describe('resolveLeaseEditMode', () => {
  it('returns FULL_DRAFT for DRAFT and disables tenant change when deposits exist', () => {
    expect(resolveLeaseEditMode('DRAFT', makeDeps())).toEqual({
      editMode: 'FULL_DRAFT',
      termsLockedReason: null,
      canChangeTenant: true,
    });
    expect(
      resolveLeaseEditMode('DRAFT', makeDeps({ depositTransactionsCount: 1 })),
    ).toEqual({
      editMode: 'FULL_DRAFT',
      termsLockedReason: null,
      canChangeTenant: false,
    });
  });

  it('returns FULL_ACTIVE for ACTIVE with no payments/amendments/schedule edits', () => {
    expect(resolveLeaseEditMode('ACTIVE', makeDeps())).toEqual({
      editMode: 'FULL_ACTIVE',
      termsLockedReason: null,
      canChangeTenant: true,
    });
  });

  it('returns EXTEND_ONLY for ACTIVE when payments, amendments, or schedule edits exist', () => {
    expect(
      resolveLeaseEditMode('ACTIVE', makeDeps({ paymentsCount: 1 })).editMode,
    ).toBe('EXTEND_ONLY');
    expect(
      resolveLeaseEditMode('ACTIVE', makeDeps({ rentAmendmentsCount: 1 })).editMode,
    ).toBe('EXTEND_ONLY');
    expect(
      resolveLeaseEditMode('ACTIVE', makeDeps({ scheduleAuditEntriesCount: 2 }))
        .editMode,
    ).toBe('EXTEND_ONLY');
  });

  it('returns NOTES_ONLY for EXPIRED and TERMINATED', () => {
    expect(resolveLeaseEditMode('EXPIRED', makeDeps()).editMode).toBe(
      'NOTES_ONLY',
    );
    expect(resolveLeaseEditMode('TERMINATED', makeDeps()).editMode).toBe(
      'NOTES_ONLY',
    );
  });
});

describe('classifyLeaseUpdate', () => {
  const current = { endDateIso: '2026-12-31' };

  it('classifies notes/attachment-only changes as NOTES_ONLY for any status', () => {
    for (const status of ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'] as const) {
      expect(
        classifyLeaseUpdate({
          status,
          current,
          changes: { notes: 'Updated note' },
          deps: makeDeps({ paymentsCount: 3 }),
        }),
      ).toEqual({ allowed: true, kind: 'NOTES_ONLY' });
    }
  });

  it('classifies DRAFT property/unit and term changes as DRAFT_EDIT without requiring a reason', () => {
    expect(
      classifyLeaseUpdate({
        status: 'DRAFT',
        current,
        changes: {
          propertyId: 'prop-2',
          unitId: 'unit-2',
          monthlyRent: 8000,
        },
        deps: makeDeps(),
      }),
    ).toEqual({ allowed: true, kind: 'DRAFT_EDIT' });
  });

  it('blocks changing property/unit on an ACTIVE lease', () => {
    const res = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { unitId: 'unit-2' },
      deps: makeDeps(),
      reason: 'Wrong unit',
    });
    expect(res.allowed).toBe(false);
    if (!res.allowed) expect(res.code).toBe('UNIT_LOCKED');
  });

  it('allows ACTIVE_TERM_CORRECTION when no financial activity and reason is provided', () => {
    const noReason = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { monthlyRent: 9000, dueDay: 10 },
      deps: makeDeps(),
    });
    expect(noReason.allowed).toBe(false);
    if (!noReason.allowed) expect(noReason.code).toBe('REASON_REQUIRED');

    const withReason = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { monthlyRent: 9000, dueDay: 10 },
      deps: makeDeps(),
      reason: 'Correct typo in monthly rent',
    });
    expect(withReason).toEqual({
      allowed: true,
      kind: 'ACTIVE_TERM_CORRECTION',
    });
  });

  it('blocks tenant change when deposits exist and blocks deposit below held balance', () => {
    const tenantRes = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { tenantId: 'tenant-2' },
      deps: makeDeps({ depositTransactionsCount: 1, heldDepositBalance: '5000.00' }),
      reason: 'Switch tenant',
    });
    expect(tenantRes.allowed).toBe(false);
    if (!tenantRes.allowed) expect(tenantRes.code).toBe('TENANT_LOCKED_BY_DEPOSITS');

    const depositRes = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { securityDeposit: 3000 },
      deps: makeDeps({ depositTransactionsCount: 1, heldDepositBalance: '5000.00' }),
      reason: 'Lower deposit',
    });
    expect(depositRes.allowed).toBe(false);
    if (!depositRes.allowed) expect(depositRes.code).toBe('DEPOSIT_BELOW_HELD');
  });

  it('allows ACTIVE_EXTENSION even when payments exist, and requires a reason', () => {
    const res = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { endDate: '2027-12-31' },
      deps: makeDeps({ paymentsCount: 5 }),
      reason: '1-year renewal agreed with tenant',
    });
    expect(res).toEqual({ allowed: true, kind: 'ACTIVE_EXTENSION' });
  });

  it('blocks shortening endDate on an ACTIVE lease with payments', () => {
    const res = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { endDate: '2026-09-30' },
      deps: makeDeps({ paymentsCount: 2 }),
      reason: 'Shorten lease',
    });
    expect(res.allowed).toBe(false);
    if (!res.allowed) expect(res.code).toBe('END_DATE_SHORTEN_LOCKED');
  });

  it('blocks term edits on EXPIRED or TERMINATED leases', () => {
    const res = classifyLeaseUpdate({
      status: 'EXPIRED',
      current,
      changes: { endDate: '2027-06-30' },
      deps: makeDeps(),
      reason: 'Extend expired lease',
    });
    expect(res.allowed).toBe(false);
    if (!res.allowed) expect(res.code).toBe('HISTORICAL_LEASE');
  });

  it('treats escalation changes as contractual term mutations (editable on DRAFT / FULL_ACTIVE, locked when payments exist)', () => {
    const draftRes = classifyLeaseUpdate({
      status: 'DRAFT',
      current,
      changes: { escalationType: 'PERCENT', escalationValue: 10 },
      deps: makeDeps(),
    });
    expect(draftRes).toEqual({ allowed: true, kind: 'DRAFT_EDIT' });

    const activeCleanRes = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { escalationType: 'PERCENT', escalationValue: 10 },
      deps: makeDeps(),
      reason: 'Add agreed 10% annual escalation',
    });
    expect(activeCleanRes).toEqual({
      allowed: true,
      kind: 'ACTIVE_TERM_CORRECTION',
    });

    const activePaidRes = classifyLeaseUpdate({
      status: 'ACTIVE',
      current,
      changes: { escalationType: 'PERCENT', escalationValue: 10 },
      deps: makeDeps({ paymentsCount: 1 }),
      reason: 'Try editing escalation after payments',
    });
    expect(activePaidRes.allowed).toBe(false);
    if (!activePaidRes.allowed) expect(activePaidRes.code).toBe('TERMS_LOCKED');
  });
});

describe('planEndDateExtension', () => {
  it('stretches a truncated final period and updates unedited dueDate, while preserving manually edited dueDate', () => {
    const oldSpecs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2026-03-10',
      dueDay: 15,
      baseMonthlyRent: '5000.00',
    });
    const newSpecs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2026-06-30',
      dueDay: 15,
      baseMonthlyRent: '5000.00',
    });

    // Unedited truncated March schedule (periodEnd 2026-03-10, dueDate clamped to 2026-03-10)
    const uneditedPlan = planEndDateExtension({
      existingSchedules: oldSpecs.map((s, idx) => ({
        id: `s-${idx}`,
        periodStartIso: s.periodStartIso,
        periodEndIso: s.periodEndIso,
        dueDateIso: s.dueDateIso,
      })),
      oldSpecs,
      newSpecs,
    });

    expect(uneditedPlan.stretchUpdates).toHaveLength(1);
    expect(uneditedPlan.stretchUpdates[0]?.id).toBe('s-2');
    expect(
      uneditedPlan.stretchUpdates[0]?.periodEnd.toISOString().slice(0, 10),
    ).toBe('2026-03-31');
    expect(
      uneditedPlan.stretchUpdates[0]?.dueDate?.toISOString().slice(0, 10),
    ).toBe('2026-03-15');

    // Manually edited dueDate on March schedule -> periodEnd stretched, dueDate untouched
    const customDuePlan = planEndDateExtension({
      existingSchedules: oldSpecs.map((s, idx) => ({
        id: `s-${idx}`,
        periodStartIso: s.periodStartIso,
        periodEndIso: s.periodEndIso,
        dueDateIso: idx === 2 ? '2026-03-05' : s.dueDateIso,
      })),
      oldSpecs,
      newSpecs,
    });

    expect(customDuePlan.stretchUpdates).toHaveLength(1);
    expect(customDuePlan.stretchUpdates[0]?.dueDate).toBeUndefined();
  });

  it('produces no stretch updates when the final period already ends naturally', () => {
    const oldSpecs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2026-03-31',
      dueDay: 5,
      baseMonthlyRent: '5000.00',
    });
    const newSpecs = buildMonthlyScheduleSpecs({
      startDateIso: '2026-01-01',
      endDateIso: '2026-06-30',
      dueDay: 5,
      baseMonthlyRent: '5000.00',
    });

    const plan = planEndDateExtension({
      existingSchedules: oldSpecs.map((s, idx) => ({
        id: `s-${idx}`,
        periodStartIso: s.periodStartIso,
        periodEndIso: s.periodEndIso,
        dueDateIso: s.dueDateIso,
      })),
      oldSpecs,
      newSpecs,
    });

    expect(plan.stretchUpdates).toHaveLength(0);
  });
});
