import type { OnboardingStatusDto, OnboardingStepDto } from '@eirady/shared';

export interface OnboardingMetricsInput {
  emailVerified: boolean;
  propertyCount: number;
  unitCount: number;
  tenantCount: number;
  activeLeaseCount: number;
  postedPaymentCount: number;
  hasBusinessName: boolean;
  onboardingDismissedAt: Date | null;
}

export function deriveOnboardingStatus(
  input: OnboardingMetricsInput,
): OnboardingStatusDto {
  const steps: OnboardingStepDto[] = [
    {
      key: 'verify_email',
      completed: input.emailVerified,
      href: '/settings',
    },
    {
      key: 'add_property',
      completed: input.propertyCount > 0,
      href: '/properties',
    },
    {
      key: 'add_unit',
      completed: input.unitCount > 0,
      href: '/units',
    },
    {
      key: 'add_tenant',
      completed: input.tenantCount > 0,
      href: '/tenants',
    },
    {
      key: 'activate_lease',
      completed: input.activeLeaseCount > 0,
      href: '/leases',
    },
    {
      key: 'record_payment',
      completed: input.postedPaymentCount > 0,
      href: '/payments',
    },
    {
      key: 'set_business_name',
      completed: input.hasBusinessName,
      href: '/settings',
    },
  ];

  const totalCount = steps.length;
  const completedCount = steps.filter((s) => s.completed).length;
  const percentComplete = Math.round((completedCount / totalCount) * 100);

  return {
    dismissed: input.onboardingDismissedAt !== null,
    dismissedAt: input.onboardingDismissedAt
      ? input.onboardingDismissedAt.toISOString()
      : null,
    completedCount,
    totalCount,
    percentComplete,
    allCompleted: completedCount === totalCount,
    steps,
  };
}
