import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Paymob Accept / Unified Checkout official 20-field lexicographical order
 * for transaction callbacks (POST `obj` payload or GET redirect query params).
 */
function readNestedField(
  source: Record<string, unknown>,
  path: readonly string[],
): string {
  let cursor: unknown = source;
  for (const segment of path) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object') {
      return '';
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }

  if (cursor === null || cursor === undefined) {
    return '';
  }
  if (typeof cursor === 'boolean') {
    return cursor ? 'true' : 'false';
  }
  return String(cursor);
}

export function extractPaymobTransactionObject(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  if (
    payload['obj'] &&
    typeof payload['obj'] === 'object' &&
    !Array.isArray(payload['obj'])
  ) {
    return payload['obj'] as Record<string, unknown>;
  }
  return payload;
}

export function buildPaymobTransactionHmacConcatenation(
  payload: Record<string, unknown>,
): string {
  const tx = extractPaymobTransactionObject(payload);

  // Supports both nested POST `obj` (`order.id`, `source_data.pan`)
  // and flattened GET redirect query params (`order`, `source_data.pan`).
  const orderId =
    tx['order'] && typeof tx['order'] === 'object'
      ? readNestedField(tx, ['order', 'id'])
      : readNestedField(tx, ['order']);

  const sourcePan =
    tx['source_data'] && typeof tx['source_data'] === 'object'
      ? readNestedField(tx, ['source_data', 'pan'])
      : readNestedField(tx, ['source_data.pan']);

  const sourceSubType =
    tx['source_data'] && typeof tx['source_data'] === 'object'
      ? readNestedField(tx, ['source_data', 'sub_type'])
      : readNestedField(tx, ['source_data.sub_type']);

  const sourceType =
    tx['source_data'] && typeof tx['source_data'] === 'object'
      ? readNestedField(tx, ['source_data', 'type'])
      : readNestedField(tx, ['source_data.type']);

  const orderedValues: readonly string[] = [
    readNestedField(tx, ['amount_cents']),
    readNestedField(tx, ['created_at']),
    readNestedField(tx, ['currency']),
    readNestedField(tx, ['error_occured']),
    readNestedField(tx, ['has_parent_transaction']),
    readNestedField(tx, ['id']),
    readNestedField(tx, ['integration_id']),
    readNestedField(tx, ['is_3d_secure']),
    readNestedField(tx, ['is_auth']),
    readNestedField(tx, ['is_capture']),
    readNestedField(tx, ['is_refunded']),
    readNestedField(tx, ['is_standalone_payment']),
    readNestedField(tx, ['is_voided']),
    orderId,
    readNestedField(tx, ['owner']),
    readNestedField(tx, ['pending']),
    sourcePan,
    sourceSubType,
    sourceType,
    readNestedField(tx, ['success']),
  ];

  return orderedValues.join('');
}

export function computePaymobTransactionHmac(
  payload: Record<string, unknown>,
  hmacSecret: string,
): string {
  const concatenated = buildPaymobTransactionHmacConcatenation(payload);
  return createHmac('sha512', hmacSecret).update(concatenated).digest('hex');
}

export function verifyPaymobTransactionHmac(
  payload: Record<string, unknown>,
  receivedHmac: string | undefined | null,
  hmacSecret: string,
): boolean {
  if (!receivedHmac || !hmacSecret) {
    return false;
  }

  const normalizedReceived = receivedHmac.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(normalizedReceived)) {
    return false;
  }

  const expectedHex = computePaymobTransactionHmac(
    payload,
    hmacSecret,
  ).toLowerCase();

  const receivedBuf = Buffer.from(normalizedReceived, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (receivedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(receivedBuf, expectedBuf);
}
