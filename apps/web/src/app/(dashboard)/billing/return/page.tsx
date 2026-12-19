'use client';

import * as React from 'react';
import { BillingInvoiceStatus, type SupportedLocale } from '@pms/shared';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  FlaskConical,
  Loader2,
  Smartphone,
  Store,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { SandboxBillingBanner } from '@/components/billing/sandbox-billing-banner';
import {
  useBillingInvoice,
  useCompleteMockCheckout,
  useEntitlements,
} from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatEgp } from '@/lib/utils';

export default function BillingReturnPage() {
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get('invoiceId');
  const isMock = searchParams.get('mock') === '1';
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');

  const invoiceQuery = useBillingInvoice(invoiceId, {
    refetchInterval: isMock ? false : 2500,
  });
  const entQuery = useEntitlements();
  const completeMock = useCompleteMockCheckout();

  const invoice = invoiceQuery.data;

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
            <Button asChild size="sm">
              <Link href="/settings?tab=billing">
                {tBill('returnPage.goToBilling')}
              </Link>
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

  const isPaid = invoice?.status === BillingInvoiceStatus.PAID;
  const isFailed =
    invoice?.status === BillingInvoiceStatus.FAILED ||
    invoice?.status === BillingInvoiceStatus.EXPIRED;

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
                  : tBill('returnPage.verifyingTitle')}
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {isPaid
                ? tBill('returnPage.paidDesc')
                : isFailed
                  ? tBill('returnPage.failedDesc')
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

          <div className="flex w-full flex-col items-center justify-center gap-2.5 pt-2 sm:w-auto sm:flex-row">
            {invoice ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full gap-1.5 sm:w-auto"
              >
                <Link href={`/billing/invoices/${invoice.id}`}>
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>{tBill('returnPage.openInvoice')}</span>
                </Link>
              </Button>
            ) : null}

            <Button asChild size="sm" className="w-full sm:w-auto">
              <Link href="/settings?tab=billing">
                {tBill('returnPage.goToBilling')}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
