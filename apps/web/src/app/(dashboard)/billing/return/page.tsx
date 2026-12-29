'use client';

import * as React from 'react';
import { BillingInvoiceStatus, type SupportedLocale } from '@eirady/shared';
import { useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
  Smartphone,
  Store,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { SandboxBillingBanner } from '@/components/billing/sandbox-billing-banner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  BILLING_KEYS,
  useBillingInvoice,
  useCancelPendingInvoice,
  useCompleteMockCheckout,
  useEntitlements,
} from '@/features/billing/hooks';
import { apiFetch } from '@/lib/api/client';
import { localizeApiError } from '@/lib/api/error-messages';
import { isActivePendingInvoice } from '@/lib/billing/pending-checkout';
import { formatEgp } from '@/lib/utils';

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 20_000;

export default function BillingReturnPage() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const invoiceId = searchParams.get('invoiceId');
  const isMock = searchParams.get('mock') === '1';
  const hasPaymobRedirectSignature = Boolean(searchParams.get('hmac'));
  const rawSearchString = searchParams.toString();
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');

  const [hasTimedOut, setHasTimedOut] = React.useState(false);
  const [pollAttempt, setPollAttempt] = React.useState(0);
  const [isSyncingRedirect, setIsSyncingRedirect] = React.useState(false);
  const syncedRef = React.useRef<string | null>(null);
  const settledInvalidatedRef = React.useRef(false);

  const entQuery = useEntitlements();
  const completeMock = useCompleteMockCheckout();
  const cancelPendingMutation = useCancelPendingInvoice();

  const [isInvoiceSettled, setIsInvoiceSettled] = React.useState(false);

  const shouldPoll =
    !isMock && Boolean(invoiceId) && !isInvoiceSettled && !hasTimedOut;

  const invoiceQuery = useBillingInvoice(invoiceId, {
    refetchInterval: shouldPoll ? POLL_INTERVAL_MS : false,
  });

  const invoice = invoiceQuery.data;
  const isPaid = invoice?.status === BillingInvoiceStatus.PAID;
  const isFailed =
    invoice?.status === BillingInvoiceStatus.FAILED ||
    invoice?.status === BillingInvoiceStatus.EXPIRED;

  const invalidateBillingState = React.useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: BILLING_KEYS.subscription }),
      queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements }),
      queryClient.invalidateQueries({ queryKey: BILLING_KEYS.invoices }),
      ...(invoiceId
        ? [
            queryClient.invalidateQueries({
              queryKey: BILLING_KEYS.invoice(invoiceId),
            }),
          ]
        : []),
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ]);
  }, [invoiceId, queryClient]);

  // Stop polling as soon as the invoice reaches a terminal status and refresh entitlements
  React.useEffect(() => {
    if (isPaid || isFailed) {
      setIsInvoiceSettled(true);
      if (!settledInvalidatedRef.current) {
        settledInvalidatedRef.current = true;
        void invalidateBillingState();
      }
    }
  }, [isPaid, isFailed, invalidateBillingState]);

  // Forward Paymob's HMAC-signed redirect query params to the backend GET webhook fallback
  // so settlement completes immediately even if the background POST webhook is delayed.
  const syncSignedRedirect = React.useCallback(async () => {
    if (isMock || !invoiceId || !hasPaymobRedirectSignature) {
      return;
    }
    setIsSyncingRedirect(true);
    try {
      await apiFetch(`/billing/webhooks/paymob?${rawSearchString}`);
      await invalidateBillingState();
    } catch {
      // Fall back silently to invoice polling if Paymob's POST webhook is handling settlement
    } finally {
      setIsSyncingRedirect(false);
    }
  }, [
    hasPaymobRedirectSignature,
    invalidateBillingState,
    invoiceId,
    isMock,
    rawSearchString,
  ]);

  React.useEffect(() => {
    if (
      isMock ||
      !invoiceId ||
      !hasPaymobRedirectSignature ||
      syncedRef.current === rawSearchString
    ) {
      return;
    }
    syncedRef.current = rawSearchString;
    void syncSignedRedirect();
  }, [
    hasPaymobRedirectSignature,
    invoiceId,
    isMock,
    rawSearchString,
    syncSignedRedirect,
  ]);

  // Bound automatic polling so the user never sees an infinite spinner
  React.useEffect(() => {
    if (!shouldPoll) {
      return;
    }
    const timer = window.setTimeout(() => {
      setHasTimedOut(true);
    }, POLL_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [shouldPoll, pollAttempt]);

  const handleCancelPending = async () => {
    if (!invoiceId) return;
    try {
      await cancelPendingMutation.mutateAsync(invoiceId);
      setIsInvoiceSettled(true);
      toast.success(tBill('pendingCheckout.cancelSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleManualRecheck = async () => {
    setHasTimedOut(false);
    setPollAttempt((prev) => prev + 1);
    if (hasPaymobRedirectSignature) {
      await syncSignedRedirect();
    }
    await invoiceQuery.refetch();
  };

  const handleMockSettle = async (
    success: boolean,
    methodType?: 'card' | 'wallet' | 'kiosk',
  ) => {
    if (!invoiceId) return;
    try {
      await completeMock.mutateAsync({
        invoiceId,
        success,
        methodType,
      });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (!invoiceId) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {tBill('returnPage.failedDesc')}
            </p>
            <Button
              render={<Link href="/settings?tab=billing" />}
              nativeButton={false}
              size="sm"
            >
              {tBill('returnPage.goToBilling')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Local Development Mock Payment Simulator (before settlement)
  if (isMock && (!invoice || invoice.status === BillingInvoiceStatus.PENDING)) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <Card>
          <CardHeader className="space-y-2">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>BILLING_PROVIDER=mock</span>
            </div>
            <CardTitle className="font-display text-xl">
              {tBill('returnPage.mockTitle')}
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed sm:text-sm">
              {tBill('returnPage.mockDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {invoice ? (
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
                <span className="font-medium">
                  {tBill(`plans.${invoice.plan}`)} (
                  {tBill(`intervals.${invoice.interval}`)})
                </span>
                <span className="font-display font-bold tabular-nums">
                  {formatEgp(invoice.amount, locale)}
                </span>
              </div>
            ) : null}

            <div className="grid gap-2.5">
              <Button
                type="button"
                className="h-auto min-h-10 justify-start gap-2.5 whitespace-normal py-2.5 text-start"
                disabled={completeMock.isPending}
                onClick={() => void handleMockSettle(true, 'card')}
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>{tBill('returnPage.mockPayCard')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-10 justify-start gap-2.5 whitespace-normal py-2.5 text-start"
                disabled={completeMock.isPending}
                onClick={() => void handleMockSettle(true, 'wallet')}
              >
                <Smartphone className="h-4 w-4 shrink-0 text-brand" />
                <span>{tBill('returnPage.mockPayWallet')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-10 justify-start gap-2.5 whitespace-normal py-2.5 text-start"
                disabled={completeMock.isPending}
                onClick={() => void handleMockSettle(true, 'kiosk')}
              >
                <Store className="h-4 w-4 shrink-0 text-brand" />
                <span>{tBill('returnPage.mockPayKiosk')}</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="h-auto min-h-10 justify-start gap-2.5 whitespace-normal py-2.5 text-start text-destructive hover:text-destructive"
                disabled={completeMock.isPending}
                onClick={() => void handleMockSettle(false, 'card')}
              >
                <XCircle className="h-4 w-4 shrink-0" />
                <span>{tBill('returnPage.mockPayFail')}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isPendingTimedOut = !isPaid && !isFailed && hasTimedOut;

  return (
    <div className="mx-auto max-w-xl space-y-4 py-8">
      <SandboxBillingBanner
        compact
        showTestCard={false}
        billingMode={entQuery.data?.billingMode}
        checkoutEnabled={entQuery.data?.checkoutEnabled}
      />
      <Card>
        <CardContent className="flex flex-col items-center gap-5 py-10 text-center">
          {isPaid ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
          ) : isFailed ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
              <XCircle className="h-7 w-7" />
            </div>
          ) : isPendingTimedOut ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Clock className="h-6 w-6" />
            </div>
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          <div className="max-w-md space-y-1.5">
            <h1 className="font-display text-xl font-bold text-foreground">
              {isPaid
                ? tBill('returnPage.paidTitle')
                : isFailed
                  ? tBill('returnPage.failedTitle')
                  : isPendingTimedOut
                    ? tBill('returnPage.pendingTimeoutTitle')
                    : tBill('returnPage.verifyingTitle')}
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {isPaid
                ? tBill('returnPage.paidDesc')
                : isFailed
                  ? tBill('returnPage.failedDesc')
                  : isPendingTimedOut
                    ? tBill('returnPage.pendingTimeoutDesc')
                    : tBill('returnPage.verifyingDesc')}
            </p>
          </div>

          {invoice ? (
            <div className="w-full max-w-sm rounded-xl border border-border bg-muted/30 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <span className="text-muted-foreground">
                  {tBill('invoices.number')}
                </span>
                <span className="break-all font-mono font-semibold" dir="ltr">
                  {invoice.number}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <span className="text-muted-foreground">
                  {tBill('invoices.plan')}
                </span>
                <span className="font-semibold">
                  {tBill(`plans.${invoice.plan}`)} —{' '}
                  {tBill(`intervals.${invoice.interval}`)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <span className="text-muted-foreground">
                  {tBill('invoices.amount')}
                </span>
                <span className="font-bold tabular-nums">
                  {formatEgp(invoice.amount, locale)}
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex w-full flex-col flex-wrap items-center justify-center gap-2.5 pt-2 sm:w-auto sm:flex-row">
            {isPendingTimedOut ? (
              <>
                {invoice &&
                isActivePendingInvoice(invoice) &&
                invoice.checkoutUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    className="w-full gap-1.5 sm:w-auto"
                    onClick={() => window.location.assign(invoice.checkoutUrl!)}
                  >
                    <CreditCard className="h-3.5 w-3.5 shrink-0" />
                    <span>{tBill('pendingCheckout.continueCta')}</span>
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5 sm:w-auto"
                  disabled={isSyncingRedirect || invoiceQuery.isFetching}
                  onClick={() => void handleManualRecheck()}
                >
                  <RefreshCw
                    className={
                      isSyncingRedirect || invoiceQuery.isFetching
                        ? 'h-3.5 w-3.5 shrink-0 animate-spin'
                        : 'h-3.5 w-3.5 shrink-0'
                    }
                  />
                  <span>{tBill('returnPage.checkStatusAgain')}</span>
                </Button>

                {invoice && isActivePendingInvoice(invoice) ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full gap-1.5 text-muted-foreground hover:text-destructive sm:w-auto"
                    disabled={cancelPendingMutation.isPending}
                    onClick={() => void handleCancelPending()}
                  >
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{tBill('pendingCheckout.cancelShort')}</span>
                  </Button>
                ) : null}
              </>
            ) : invoice ? (
              <Button
                render={<Link href={`/billing/invoices/${invoice.id}`} />}
                nativeButton={false}
                variant="outline"
                size="sm"
                className="w-full gap-1.5 sm:w-auto"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span>{tBill('returnPage.openInvoice')}</span>
              </Button>
            ) : null}

            <Button
              render={<Link href="/settings?tab=billing" />}
              nativeButton={false}
              size="sm"
              variant={isPendingTimedOut ? 'outline' : 'default'}
              className="w-full sm:w-auto"
            >
              {tBill('returnPage.goToBilling')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
