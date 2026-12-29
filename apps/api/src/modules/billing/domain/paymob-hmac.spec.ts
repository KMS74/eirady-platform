import {
  buildPaymobTransactionHmacConcatenation,
  computePaymobTransactionHmac,
  verifyPaymobTransactionHmac,
} from './paymob-hmac.js';

describe('Paymob Transaction Callback HMAC Verification', () => {
  const secret = 'paymob_test_hmac_secret_key_egypt_2026';

  const sampleWebhookPayload: Record<string, unknown> = {
    type: 'TRANSACTION',
    obj: {
      id: 192837465,
      pending: false,
      amount_cents: 34900,
      success: true,
      is_auth: false,
      is_capture: false,
      is_standalone_payment: true,
      is_voided: false,
      is_refunded: false,
      is_3d_secure: true,
      integration_id: 441122,
      has_parent_transaction: false,
      order: {
        id: 88776655,
        merchant_order_id: 'inv-uuid-123',
      },
      created_at: '2026-12-17T18:00:00.000000',
      currency: 'EGP',
      source_data: {
        pan: '2346',
        type: 'card',
        sub_type: 'MasterCard',
      },
      error_occured: false,
      owner: 332211,
    },
  };

  it('concatenates the 20 documented Paymob fields in exact lexicographical order', () => {
    const concat = buildPaymobTransactionHmacConcatenation(sampleWebhookPayload);
    expect(concat).toBe(
      [
        '34900', // amount_cents
        '2026-12-17T18:00:00.000000', // created_at
        'EGP', // currency
        'false', // error_occured
        'false', // has_parent_transaction
        '192837465', // id
        '441122', // integration_id
        'true', // is_3d_secure
        'false', // is_auth
        'false', // is_capture
        'false', // is_refunded
        'true', // is_standalone_payment
        'false', // is_voided
        '88776655', // order.id
        '332211', // owner
        'false', // pending
        '2346', // source_data.pan
        'MasterCard', // source_data.sub_type
        'card', // source_data.type
        'true', // success
      ].join(''),
    );
  });

  it('accepts valid SHA-512 HMAC for both nested POST webhook and flat GET redirect payloads', () => {
    const validHmac = computePaymobTransactionHmac(sampleWebhookPayload, secret);
    expect(validHmac).toHaveLength(128);
    expect(
      verifyPaymobTransactionHmac(sampleWebhookPayload, validHmac, secret),
    ).toBe(true);
    expect(
      verifyPaymobTransactionHmac(
        sampleWebhookPayload,
        validHmac.toUpperCase(),
        secret,
      ),
    ).toBe(true);

    const flatQueryPayload: Record<string, unknown> = {
      amount_cents: '34900',
      created_at: '2026-12-17T18:00:00.000000',
      currency: 'EGP',
      error_occured: 'false',
      has_parent_transaction: 'false',
      id: '192837465',
      integration_id: '441122',
      is_3d_secure: 'true',
      is_auth: 'false',
      is_capture: 'false',
      is_refunded: 'false',
      is_standalone_payment: 'true',
      is_voided: 'false',
      order: '88776655',
      owner: '332211',
      pending: 'false',
      'source_data.pan': '2346',
      'source_data.sub_type': 'MasterCard',
      'source_data.type': 'card',
      success: 'true',
    };

    expect(
      verifyPaymobTransactionHmac(flatQueryPayload, validHmac, secret),
    ).toBe(true);
  });

  it('rejects tampered amounts, wrong secrets, malformed hex, and empty signatures', () => {
    const validHmac = computePaymobTransactionHmac(sampleWebhookPayload, secret);

    const tamperedPayload: Record<string, unknown> = {
      ...sampleWebhookPayload,
      obj: {
        ...(sampleWebhookPayload['obj'] as Record<string, unknown>),
        amount_cents: 14900,
      },
    };

    expect(
      verifyPaymobTransactionHmac(tamperedPayload, validHmac, secret),
    ).toBe(false);
    expect(
      verifyPaymobTransactionHmac(sampleWebhookPayload, validHmac, 'wrong_key'),
    ).toBe(false);
    expect(
      verifyPaymobTransactionHmac(sampleWebhookPayload, 'not-hex', secret),
    ).toBe(false);
    expect(verifyPaymobTransactionHmac(sampleWebhookPayload, '', secret)).toBe(
      false,
    );
  });
});
