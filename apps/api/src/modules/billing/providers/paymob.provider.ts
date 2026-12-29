import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@/config/env.config.js';
import {
  extractPaymobTransactionObject,
  verifyPaymobTransactionHmac,
} from '@/modules/billing/domain/paymob-hmac.js';
import type {
  BillingProvider,
  CreateCheckoutInput,
  CreateCheckoutResult,
  ParsedBillingWebhook,
} from './billing-provider.interface.js';

interface PaymobIntentionResponse {
  id?: string | number;
  client_secret?: string;
  intention_order_id?: number | string;
}

interface FetchHttpResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

export function formatPaymobMethodLabel(
  tx: Record<string, unknown>,
): string | null {
  const sourceData =
    tx['source_data'] && typeof tx['source_data'] === 'object'
      ? (tx['source_data'] as Record<string, unknown>)
      : null;

  const rawType = String(
    sourceData?.['type'] ?? tx['source_data.type'] ?? '',
  ).toLowerCase();
  const subType = String(
    sourceData?.['sub_type'] ?? tx['source_data.sub_type'] ?? '',
  ).trim();
  const pan = String(
    sourceData?.['pan'] ?? tx['source_data.pan'] ?? '',
  ).trim();

  if (rawType === 'card') {
    const brand = subType || 'Card';
    const last4 = pan ? ` •••• ${pan.slice(-4)}` : '';
    return `${brand}${last4}`;
  }

  if (rawType === 'wallet') {
    return subType ? `Mobile Wallet (${subType})` : 'Mobile Wallet';
  }

  if (rawType === 'aggregator' || rawType === 'kiosk' || subType.toLowerCase().includes('aman') || subType.toLowerCase().includes('fawry')) {
    return subType ? `Kiosk (${subType})` : 'Fawry / Kiosk';
  }

  if (subType) {
    return subType;
  }
  return rawType ? rawType.toUpperCase() : null;
}

export function parsePaymobWebhookPayload(
  providerName: 'paymob' | 'mock',
  input: {
    body: Record<string, unknown>;
    query: Record<string, string | undefined>;
  },
  hmacSecret: string,
): ParsedBillingWebhook {
  const receivedHmac =
    input.query['hmac'] ??
    (typeof input.body['hmac'] === 'string' ? input.body['hmac'] : undefined);

  const hmacValid = verifyPaymobTransactionHmac(
    input.body,
    receivedHmac,
    hmacSecret,
  );

  const tx = extractPaymobTransactionObject(input.body);
  const providerTxnId =
    tx['id'] !== undefined && tx['id'] !== null ? String(tx['id']) : null;

  const orderObj =
    tx['order'] && typeof tx['order'] === 'object'
      ? (tx['order'] as Record<string, unknown>)
      : null;

  const providerOrderId = orderObj?.['id']
    ? String(orderObj['id'])
    : tx['order']
      ? String(tx['order'])
      : null;

  const claimsExtra =
    tx['payment_key_claims'] &&
    typeof tx['payment_key_claims'] === 'object' &&
    (tx['payment_key_claims'] as Record<string, unknown>)['extra'] &&
    typeof (tx['payment_key_claims'] as Record<string, unknown>)['extra'] ===
      'object'
      ? ((tx['payment_key_claims'] as Record<string, unknown>)[
          'extra'
        ] as Record<string, unknown>)
      : null;

  const invoiceReference =
    (typeof orderObj?.['merchant_order_id'] === 'string'
      ? orderObj['merchant_order_id']
      : null) ??
    (typeof tx['merchant_order_id'] === 'string'
      ? (tx['merchant_order_id'] as string)
      : null) ??
    (typeof claimsExtra?.['invoice_id'] === 'string'
      ? (claimsExtra['invoice_id'] as string)
      : null) ??
    (typeof tx['invoiceId'] === 'string' ? (tx['invoiceId'] as string) : null);

  const success = tx['success'] === true || tx['success'] === 'true';
  const pending = tx['pending'] === true || tx['pending'] === 'true';
  const amountCents = Number(tx['amount_cents'] ?? 0);
  const currency = String(tx['currency'] ?? 'EGP');
  const outcomeTag = success ? 'paid' : pending ? 'pending' : 'failed';
  const eventKey = `${providerName}:${providerTxnId ?? 'unknown'}:${outcomeTag}`;

  return {
    provider: providerName,
    hmacValid,
    eventKey,
    invoiceReference,
    providerOrderId,
    providerTxnId,
    success,
    pending,
    amountCents: Number.isFinite(amountCents) ? amountCents : 0,
    currency,
    paymentMethodLabel: formatPaymobMethodLabel(tx),
  };
}

@Injectable()
export class PaymobBillingProvider implements BillingProvider {
  public readonly name = 'paymob' as const;
  private readonly logger = new Logger(PaymobBillingProvider.name);

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async createCheckout(
    input: CreateCheckoutInput,
  ): Promise<CreateCheckoutResult> {
    const baseUrl = this.configService
      .get('PAYMOB_BASE_URL', { infer: true })
      .replace(/\/+$/, '');
    const secretKey =
      this.configService.get('PAYMOB_SECRET_KEY', { infer: true }) ?? '';
    const publicKey =
      this.configService.get('PAYMOB_PUBLIC_KEY', { infer: true }) ?? '';
    const appPublicUrl = this.configService
      .get('APP_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');
    const apiPublicUrl = this.configService
      .get('API_PUBLIC_URL', { infer: true })
      .replace(/\/+$/, '');

    const integrationIds = (
      this.configService.get('PAYMOB_INTEGRATION_IDS', { infer: true }) ?? ''
    )
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    const requestBody = {
      amount: input.amountCents,
      currency: input.currency,
      expiration: input.expirationSeconds,
      payment_methods: integrationIds,
      items: [
        {
          name: `Eirady ${input.plan} (${input.interval})`,
          amount: input.amountCents,
          description: `Subscription invoice ${input.invoiceNumber}`,
          quantity: 1,
        },
      ],
      billing_data: {
        first_name: input.customer.firstName || 'Landlord',
        last_name: input.customer.lastName || 'Account',
        email: input.customer.email,
        phone_number: input.customer.phone || '+201000000000',
        country: 'EG',
        city: 'Cairo',
        state: 'Cairo',
        street: 'NA',
        building: 'NA',
        floor: 'NA',
        apartment: 'NA',
      },
      special_reference: input.invoiceId,
      extras: {
        invoice_id: input.invoiceId,
        invoice_number: input.invoiceNumber,
      },
      notification_url: `${apiPublicUrl}/api/v1/billing/webhooks/paymob`,
      redirection_url: `${appPublicUrl}/billing/return?invoiceId=${encodeURIComponent(input.invoiceId)}`,
    };

    let response: FetchHttpResponse;
    try {
      response = (await fetch(`${baseUrl}/v1/intention/`, {
        method: 'POST',
        headers: {
          Authorization: `Token ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })) as unknown as FetchHttpResponse;
    } catch (error) {
      this.logger.error(
        `Failed reaching Paymob Intention API: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException(
        'Unable to reach payment gateway. Please try again shortly.',
      );
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      this.logger.error(
        `Paymob Intention API rejected request (${response.status}): ${errorText.slice(0, 500)}`,
      );
      throw new BadGatewayException(
        'Payment gateway rejected checkout initialization.',
      );
    }

    const data = (await response.json()) as PaymobIntentionResponse;
    if (!data.client_secret) {
      throw new BadGatewayException(
        'Payment gateway response missing client_secret',
      );
    }

    const providerOrderId = String(
      data.intention_order_id ?? data.id ?? input.invoiceNumber,
    );
    const checkoutUrl = `${baseUrl}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`;

    return {
      provider: 'paymob',
      checkoutUrl,
      providerOrderId,
    };
  }

  parseWebhook(input: {
    body: Record<string, unknown>;
    query: Record<string, string | undefined>;
  }): ParsedBillingWebhook {
    const hmacSecret =
      this.configService.get('PAYMOB_HMAC_SECRET', { infer: true }) ?? '';
    return parsePaymobWebhookPayload('paymob', input, hmacSecret);
  }
}
