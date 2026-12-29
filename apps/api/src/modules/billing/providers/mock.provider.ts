import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';
import type { EnvConfig } from '@/config/env.config.js';
import { computePaymobTransactionHmac } from '@/modules/billing/domain/paymob-hmac.js';
import type {
  BillingProvider,
  CreateCheckoutInput,
  CreateCheckoutResult,
  ParsedBillingWebhook,
} from './billing-provider.interface.js';
import { parsePaymobWebhookPayload } from './paymob.provider.js';

export const MOCK_PAYMOB_HMAC_SECRET =
  'mock_paymob_hmac_secret_for_local_dev_and_e2e_2026';

@Injectable()
export class MockBillingProvider implements BillingProvider {
  public readonly name = 'mock' as const;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  getHmacSecret(): string {
    return (
      this.configService.get('PAYMOB_HMAC_SECRET', { infer: true }) ||
      MOCK_PAYMOB_HMAC_SECRET
    );
  }

  async createCheckout(
    input: CreateCheckoutInput,
  ): Promise<CreateCheckoutResult> {
    const appPublicUrl = this.configService
      .get('APP_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');
    const providerOrderId = `MOCK-ORD-${randomInt(10000000, 99999999)}`;
    const checkoutUrl = `${appPublicUrl}/billing/return?invoiceId=${encodeURIComponent(input.invoiceId)}&mock=1`;

    return {
      provider: 'mock',
      checkoutUrl,
      providerOrderId,
    };
  }

  parseWebhook(input: {
    body: Record<string, unknown>;
    query: Record<string, string | undefined>;
  }): ParsedBillingWebhook {
    return parsePaymobWebhookPayload('mock', input, this.getHmacSecret());
  }

  buildSignedMockWebhook(params: {
    invoiceId: string;
    providerOrderId: string;
    amountCents: number;
    currency: string;
    success: boolean;
    txnId?: string;
    methodType?: 'card' | 'wallet' | 'kiosk';
  }): { body: Record<string, unknown>; hmac: string } {
    const txnId = params.txnId ?? String(randomInt(100000000, 999999999));
    const sourceData =
      params.methodType === 'wallet'
        ? { pan: '01012345678', sub_type: 'Vodafone Cash', type: 'wallet' }
        : params.methodType === 'kiosk'
          ? { pan: '', sub_type: 'Aman / Fawry', type: 'aggregator' }
          : { pan: '4242', sub_type: 'Visa', type: 'card' };

    const body: Record<string, unknown> = {
      type: 'TRANSACTION',
      obj: {
        id: txnId,
        pending: false,
        amount_cents: params.amountCents,
        success: params.success,
        is_auth: false,
        is_capture: false,
        is_standalone_payment: true,
        is_voided: false,
        is_refunded: false,
        is_3d_secure: true,
        integration_id: 990011,
        has_parent_transaction: false,
        order: {
          id: params.providerOrderId,
          merchant_order_id: params.invoiceId,
        },
        created_at: new Date().toISOString(),
        currency: params.currency,
        source_data: sourceData,
        error_occured: !params.success,
        owner: 100001,
      },
    };

    const hmac = computePaymobTransactionHmac(body, this.getHmacSecret());
    return { body, hmac };
  }
}
