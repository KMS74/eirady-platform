import { type BillingMode, TRIAL_DAYS } from '@eirady/shared';

export interface BillingRuntimeInput {
  billingProvider: 'mock' | 'paymob';
  billingMode?: BillingMode;
  paymobSecretKey?: string;
  sandboxAllowCheckout?: boolean;
  trialDaysOverride?: number;
}

export interface BillingRuntimeConfig {
  billingMode: BillingMode;
  checkoutEnabled: boolean;
  trialDays: number;
}

/**
 * Resolves whether billing is operating in sandbox (test) or live mode.
 * Explicit BILLING_MODE takes precedence; otherwise mock provider or Paymob
 * test keys (`*_test_*`) automatically resolve to `sandbox`.
 */
export function resolveBillingMode(
  input: Pick<
    BillingRuntimeInput,
    'billingProvider' | 'billingMode' | 'paymobSecretKey'
  >,
): BillingMode {
  if (input.billingMode) {
    return input.billingMode;
  }
  if (input.billingProvider === 'mock') {
    return 'sandbox';
  }
  if (input.paymobSecretKey && /_test_/i.test(input.paymobSecretKey)) {
    return 'sandbox';
  }
  return 'live';
}

export function resolveBillingRuntimeConfig(
  input: BillingRuntimeInput,
): BillingRuntimeConfig {
  const billingMode = resolveBillingMode(input);
  const checkoutEnabled =
    billingMode === 'live' ? true : (input.sandboxAllowCheckout ?? true);
  const trialDays = input.trialDaysOverride ?? TRIAL_DAYS;

  return {
    billingMode,
    checkoutEnabled,
    trialDays,
  };
}
