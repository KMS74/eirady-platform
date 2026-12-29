import type { BillingInterval, PlanCode } from '@eirady/shared';

export const BILLING_PROVIDER_TOKEN = Symbol('BILLING_PROVIDER_TOKEN');

export interface BillingCheckoutCustomer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface CreateCheckoutInput {
  invoiceId: string;
  invoiceNumber: string;
  plan: PlanCode;
  interval: BillingInterval;
  amountCents: number;
  currency: string;
  expirationSeconds: number;
  customer: BillingCheckoutCustomer;
}

export interface CreateCheckoutResult {
  provider: 'paymob' | 'mock';
  checkoutUrl: string;
  providerOrderId: string;
}

export interface ParsedBillingWebhook {
  provider: 'paymob' | 'mock';
  hmacValid: boolean;
  eventKey: string;
  invoiceReference: string | null;
  providerOrderId: string | null;
  providerTxnId: string | null;
  success: boolean;
  pending: boolean;
  amountCents: number;
  currency: string;
  paymentMethodLabel: string | null;
}

export interface BillingProvider {
  readonly name: 'paymob' | 'mock';
  createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult>;
  parseWebhook(input: {
    body: Record<string, unknown>;
    query: Record<string, string | undefined>;
  }): ParsedBillingWebhook;
}
