import { deriveOnboardingStatus } from './onboarding.helper.js';

describe('deriveOnboardingStatus', () => {
  it('computes partial completion accurately for a newly verified landlord', () => {
    const status = deriveOnboardingStatus({
      emailVerified: true,
      propertyCount: 1,
      unitCount: 0,
      tenantCount: 0,
      activeLeaseCount: 0,
      postedPaymentCount: 0,
      hasBusinessName: false,
      onboardingDismissedAt: null,
    });

    expect(status.completedCount).toBe(2);
    expect(status.totalCount).toBe(7);
    expect(status.percentComplete).toBe(29);
    expect(status.allCompleted).toBe(false);
    expect(status.dismissed).toBe(false);
  });

  it('marks allCompleted and dismissed when all 7 steps are satisfied', () => {
    const now = new Date('2026-12-19T00:00:00Z');
    const status = deriveOnboardingStatus({
      emailVerified: true,
      propertyCount: 2,
      unitCount: 5,
      tenantCount: 3,
      activeLeaseCount: 2,
      postedPaymentCount: 1,
      hasBusinessName: true,
      onboardingDismissedAt: now,
    });

    expect(status.completedCount).toBe(7);
    expect(status.percentComplete).toBe(100);
    expect(status.allCompleted).toBe(true);
    expect(status.dismissed).toBe(true);
    expect(status.dismissedAt).toBe(now.toISOString());
  });
});
