import {
  BillingErrorCode,
  BillingInvoiceStatus,
  type BillingInvoiceDto,
} from '@eirady/shared';

export function isActivePendingInvoice(
  invoice: BillingInvoiceDto | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!invoice || invoice.status !== BillingInvoiceStatus.PENDING) {
    return false;
  }
  if (!invoice.expiresAt) {
    return true;
  }
  const expiresMs = Date.parse(invoice.expiresAt);
  return Number.isNaN(expiresMs) || expiresMs > nowMs;
}

export function findActivePendingInvoice(
  invoices: readonly BillingInvoiceDto[] | undefined,
  nowMs = Date.now(),
): BillingInvoiceDto | null {
  if (!invoices || invoices.length === 0) {
    return null;
  }
  return invoices.find((inv) => isActivePendingInvoice(inv, nowMs)) ?? null;
}

export function getRemainingMinutes(
  expiresAt: string | null | undefined,
  nowMs = Date.now(),
): number | null {
  if (!expiresAt) {
    return null;
  }
  const expiresMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresMs)) {
    return null;
  }
  const diffMs = expiresMs - nowMs;
  if (diffMs <= 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(diffMs / 60_000));
}

export function extractPendingCheckoutConflict(
  error: unknown,
): BillingInvoiceDto | null {
  if (!error || typeof error !== 'object') {
    return null;
  }
  const errObj = error as {
    status?: number;
    details?: Record<string, unknown>;
    data?: Record<string, unknown>;
  };
  const payload = errObj.details ?? errObj.data;
  if (
    payload &&
    payload['code'] === BillingErrorCode.PENDING_CHECKOUT_EXISTS &&
    payload['pendingInvoice'] &&
    typeof payload['pendingInvoice'] === 'object'
  ) {
    return payload['pendingInvoice'] as BillingInvoiceDto;
  }
  return null;
}
