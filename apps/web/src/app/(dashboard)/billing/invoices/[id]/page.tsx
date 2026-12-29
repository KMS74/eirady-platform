'use client';

import { BillingInvoiceStatus, type SupportedLocale } from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Printer,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useBillingInvoice, useEntitlements } from '@/features/billing/hooks';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

export default function BillingInvoicePrintPage() {
  const params = useParams<{ id: string }>();
  const locale = useLocale() as SupportedLocale;
  const tApp = useTranslations('app');
  const tBill = useTranslations('billing');
  const tCommon = useTranslations('common');

  const {
    data: invoice,
    isLoading,
    isError,
    refetch,
  } = useBillingInvoice(params.id);
  const { data: ent } = useEntitlements();
  const isSandbox = ent?.billingMode === 'sandbox';

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[760px] space-y-4">
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-[520px] w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !invoice) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
          <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            {tCommon('retry')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;
  const isPaid = invoice.status === BillingInvoiceStatus.PAID;
  const isFailed =
    invoice.status === BillingInvoiceStatus.FAILED ||
    invoice.status === BillingInvoiceStatus.EXPIRED;
  const hasCredit = Number(invoice.creditApplied) > 0;

  return (
    <div className="mx-auto max-w-[760px] space-y-5 print:max-w-none print:space-y-0">
      {/* Screen Toolbar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 print:hidden">
        <Button
          render={<Link href="/settings?tab=billing" />}
          nativeButton={false}
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2"
        >
          <BackIcon className="h-4 w-4" />
          <span>{tCommon('back')}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          className="gap-1.5"
          onClick={() => window.print()}
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{tBill('invoices.printInvoice')}</span>
        </Button>
      </div>

      {/* Printable Invoice Voucher */}
      <article className="glass-panel overflow-hidden rounded-2xl print:rounded-xl print:border print:border-slate-300 print:bg-white print:text-slate-900 print:shadow-none">
        {isSandbox ? (
          <div className="flex items-center justify-center gap-2 border-b border-amber-500/40 bg-amber-500/15 px-4 py-2 text-center text-xs font-bold tracking-wide text-amber-950 dark:text-amber-100 print:border-amber-400 print:bg-amber-50 print:text-amber-900">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>{tBill('sandbox.invoiceWatermark')}</span>
          </div>
        ) : null}
        <header className="bg-sidebar px-4 py-5 text-white sm:px-9 sm:py-7 print:bg-slate-900 print:px-6 print:py-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <BrandLogoMark size="lg" />
              <div>
                <p className="text-xs font-medium text-emerald-300/90">
                  {tApp('brand')}
                </p>
                <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {tBill('invoices.officialTitle')}
                </h1>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <p
                className="font-mono text-sm font-bold tracking-wider text-white"
                dir="ltr"
              >
                {invoice.number}
              </p>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                  isPaid
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                    : isFailed
                      ? 'bg-red-500/20 text-red-200 ring-1 ring-red-400/40'
                      : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40',
                )}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : isFailed ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                <span>{tBill(`invoiceStatuses.${invoice.status}`)}</span>
              </span>
            </div>
          </div>
        </header>

        <div className="space-y-6 px-4 py-5 sm:px-9 sm:py-8 print:px-6 print:py-5">
          {/* Customer & Invoice Meta */}
          <section className="grid gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-2 sm:p-5 print:border-slate-200 print:bg-slate-50">
            <div className="min-w-0 space-y-1 text-xs">
              <p className="font-medium text-muted-foreground">
                {tBill('invoices.issuedTo')}
              </p>
              {invoice.customerBusinessName ? (
                <p className="text-sm font-bold text-foreground">
                  {invoice.customerBusinessName}
                </p>
              ) : null}
              <p className="text-sm font-semibold text-foreground">
                {invoice.customerName}
              </p>
              <p className="break-all text-muted-foreground" dir="ltr">
                {invoice.customerEmail}
              </p>
            </div>

            <div className="min-w-0 space-y-2 border-t border-border/80 pt-4 text-xs sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0 print:border-s print:border-t-0 print:border-slate-200 print:ps-4 print:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                <span className="text-muted-foreground">
                  {tBill('invoices.date')}
                </span>
                <span className="text-end font-semibold tabular-nums">
                  {formatCairoDate(
                    (invoice.paidAt ?? invoice.createdAt).slice(0, 10),
                    locale,
                  )}
                </span>
              </div>
              {invoice.periodStart && invoice.periodEnd ? (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                  <span className="text-muted-foreground">
                    {tBill('invoices.billingPeriod')}
                  </span>
                  <span className="text-end font-semibold tabular-nums">
                    {formatCairoDate(invoice.periodStart.slice(0, 10), locale)}{' '}
                    — {formatCairoDate(invoice.periodEnd.slice(0, 10), locale)}
                  </span>
                </div>
              ) : null}
              {invoice.paymentMethodLabel ? (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                  <span className="text-muted-foreground">
                    {tBill('invoices.method')}
                  </span>
                  <span className="text-end font-semibold">
                    {invoice.paymentMethodLabel}
                  </span>
                </div>
              ) : null}
              {invoice.providerTxnId ? (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                  <span className="text-muted-foreground">
                    {tBill('invoices.txnRef')}
                  </span>
                  <span
                    className="min-w-0 break-all text-end font-mono font-semibold"
                    dir="ltr"
                  >
                    {invoice.providerTxnId}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {/* Line Items */}
          <div className="overflow-hidden rounded-xl border border-border print:border-slate-200">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs font-semibold">
                    {tBill('invoices.plan')}
                  </TableHead>
                  <TableHead className="text-end text-xs font-semibold">
                    {tBill('invoices.amount')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-xs font-medium">
                    {tApp('brand')} — {tBill(`plans.${invoice.plan}`)} (
                    {tBill(`intervals.${invoice.interval}`)})
                  </TableCell>
                  <TableCell className="text-end text-xs font-semibold tabular-nums">
                    {formatEgp(invoice.listPrice, locale)}
                  </TableCell>
                </TableRow>

                {hasCredit ? (
                  <TableRow>
                    <TableCell className="text-xs text-emerald-700 dark:text-emerald-400">
                      {tBill('invoices.proratedCredit')}
                    </TableCell>
                    <TableCell className="text-end text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      - {formatEgp(invoice.creditApplied, locale)}
                    </TableCell>
                  </TableRow>
                ) : null}

                <TableRow className="border-t-2 border-border bg-muted/35 font-bold hover:bg-muted/35">
                  <TableCell className="text-xs">
                    {tBill('invoices.totalPaid')}
                  </TableCell>
                  <TableCell className="text-end text-sm font-bold tabular-nums">
                    {formatEgp(invoice.amount, locale)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-6 py-4 text-[11px] text-muted-foreground sm:px-9">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span>
              {tApp('brand')} — {tBill('invoices.officialTitle')}
            </span>
          </div>
          <span className="font-mono" dir="ltr">
            {invoice.number}
          </span>
        </footer>
      </article>
    </div>
  );
}
