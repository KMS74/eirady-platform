import { TRIAL_DAYS } from '@eirady/shared';
import {
  resolveBillingMode,
  resolveBillingRuntimeConfig,
} from './billing-mode.js';

describe('billing-mode', () => {
  describe('resolveBillingMode', () => {
    it('honors explicit BILLING_MODE over provider and key heuristics', () => {
      expect(
        resolveBillingMode({
          billingProvider: 'paymob',
          billingMode: 'sandbox',
          paymobSecretKey: 'egy_sk_live_abc123',
        }),
      ).toBe('sandbox');

      expect(
        resolveBillingMode({
          billingProvider: 'paymob',
          billingMode: 'live',
          paymobSecretKey: 'egy_sk_test_abc123',
        }),
      ).toBe('live');
    });

    it('defaults to sandbox when BILLING_PROVIDER is mock', () => {
      expect(
        resolveBillingMode({
          billingProvider: 'mock',
        }),
      ).toBe('sandbox');
    });

    it('auto-detects sandbox when Paymob secret key contains _test_', () => {
      expect(
        resolveBillingMode({
          billingProvider: 'paymob',
          paymobSecretKey: 'egy_sk_test_1234567890abcdef',
        }),
      ).toBe('sandbox');
    });

    it('resolves to live when Paymob secret key is a live key', () => {
      expect(
        resolveBillingMode({
          billingProvider: 'paymob',
          paymobSecretKey: 'egy_sk_live_1234567890abcdef',
        }),
      ).toBe('live');
    });
  });

  describe('resolveBillingRuntimeConfig', () => {
    it('enables checkout in sandbox by default and respects sandboxAllowCheckout=false', () => {
      const defaultSandbox = resolveBillingRuntimeConfig({
        billingProvider: 'paymob',
        paymobSecretKey: 'egy_sk_test_xyz',
      });
      expect(defaultSandbox).toEqual({
        billingMode: 'sandbox',
        checkoutEnabled: true,
        trialDays: TRIAL_DAYS,
      });

      const pausedSandbox = resolveBillingRuntimeConfig({
        billingProvider: 'paymob',
        paymobSecretKey: 'egy_sk_test_xyz',
        sandboxAllowCheckout: false,
        trialDaysOverride: 60,
      });
      expect(pausedSandbox).toEqual({
        billingMode: 'sandbox',
        checkoutEnabled: false,
        trialDays: 60,
      });
    });

    it('always enables checkout in live mode regardless of sandboxAllowCheckout', () => {
      const liveCfg = resolveBillingRuntimeConfig({
        billingProvider: 'paymob',
        paymobSecretKey: 'egy_sk_live_xyz',
        sandboxAllowCheckout: false,
      });
      expect(liveCfg).toEqual({
        billingMode: 'live',
        checkoutEnabled: true,
        trialDays: TRIAL_DAYS,
      });
    });
  });
});
