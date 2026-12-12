'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  Printer,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePaymentDetail } from '@/features/payments/hooks';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function PaymentReceiptPage() {
  const params = useParams<{ id: string }>();
  const paymentId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tApp = useTranslations('app');
  const tPay = useTranslations('payments');
  const tLeases = useTranslations('leases');
  const tSched = useTranslations('rentSchedules');
  const tCommon = useTranslations('common');

  const { data: payment, isLoading, isError, refetch } =
    usePaymentDetail(paymentId);

  if (isLoading) {
    return <Skeleton className="mx-auto h-96 max-w-2xl rounded-xl" />;
  }

  if (isError || !payment) {
    return (
      <Card className="mx-auto max-w-2xl">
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
  const receiptShortNo = `RCP-${payment.id.slice(0, 8).toUpperCase()}`;

  const handleCopyWhatsApp = async () => {
    const lines = [
      `${tPay('receiptTitle')} (${receiptShortNo})`,
      `${tPay('receivedFrom')}: ${payment.tenantName}`,
      `${tPay('propertyUnit')}: ${payment.propertyName} - ${payment.unitNumber}`,
      `${tPay('amount')}: ${formatEgp(payment.amount, locale)}`,
      `${tPay('paymentDate')}: ${formatCairoDate(payment.paymentDate, locale)}`,
      `${tPay('paymentMethod')}: ${tLeases(`paymentMethods.${payment.paymentMethod}`)}`,
      ...(payment.referenceNumber
        ? [`${tPay('referenceNumber')}: ${payment.referenceNumber}`]
        : []),
      `${tPay('receivedBy')}: ${payment.landlordName}`,
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    toast.success(tPay('copiedWhatsApp'));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Toolbar hidden during printing */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/payments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="h-4 w-4" />
          <span>{tCommon('back')}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {payment.receiptAttachment?.downloadUrl ? (
            <Button asChild variant="outline" size="sm">
              <a
                href={payment.receiptAttachment.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="h-4 w-4" />
                <span>{tPay('receiptFile')}</span>
              </a>
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleCopyWhatsApp()}
          >
            <Copy className="h-4 w-4" />
            <span>{tPay('copyWhatsApp')}</span>
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>{tPay('printReceipt')}</span>
          </Button>
        </div>
      </div>

      {/* Printable Formal Receipt Card */}
      <Card className="overflow-hidden border-border shadow-sm print:border-slate-300 print:shadow-none">
        <CardContent className="space-y-6 p-6 sm:p-10">
          {payment.status === 'REVERSED' ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>
                <p>{tPay('reversedBanner')}</p>
                {payment.reversalReason ? (
                  <p className="mt-0.5 text-xs font-normal opacity-90">
                    {payment.reversalReason}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="font-display text-xl font-bold tracking-tight">
                {tApp('brand')}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">
                {tPay('receiptTitle')}
              </h1>
            </div>

            <div className="space-y-1 text-start sm:text-end">
              <p className="text-xs text-muted-foreground">
                {tPay('receiptNumber')}
              </p>
              <p className="font-mono text-sm font-bold" dir="ltr">
                {receiptShortNo}
              </p>
              <Badge
                variant={
                  payment.status === 'POSTED' ? 'positive' : 'destructive'
                }
              >
                {tPay(`statuses.${payment.status}`)}
              </Badge>
            </div>
          </div>

          <Separator />

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                {tPay('receivedFrom')}
              </p>
              <p className="font-semibold">{payment.tenantName}</p>
              <p className="text-xs text-muted-foreground tabular-nums" dir="ltr">
                {payment.tenantPhone}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                {tPay('receivedBy')}
              </p>
              <p className="font-semibold">{payment.landlordName}</p>
              {payment.landlordPhone ? (
                <p
                  className="text-xs text-muted-foreground tabular-nums"
                  dir="ltr"
                >
                  {payment.landlordPhone}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                {tPay('propertyUnit')}
              </p>
              <p className="font-semibold">
                {payment.propertyName} — {payment.unitNumber}
              </p>
              <p className="text-xs text-muted-foreground">
                {payment.propertyAddress}, {payment.propertyCity}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                {tPay('paymentDate')} / {tPay('paymentMethod')}
              </p>
              <p className="font-semibold tabular-nums">
                {formatCairoDate(payment.paymentDate, locale)} —{' '}
                {tLeases(`paymentMethods.${payment.paymentMethod}`)}
              </p>
              {payment.referenceNumber ? (
                <p className="text-xs text-muted-foreground" dir="ltr">
                  {tPay('referenceNumber')}: {payment.referenceNumber}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted/35 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs text-muted-foreground">{tPay('amount')}</p>
              <p className="mt-1 font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatEgp(payment.amount, locale)}
              </p>
            </div>

            <div className="space-y-1 text-xs tabular-nums sm:text-end">
              <div>
                {tPay('allocatedAmount')}:{' '}
                <strong>{formatEgp(payment.allocatedAmount, locale)}</strong>
              </div>
              {Number(payment.unallocatedAmount) > 0 ? (
                <div className="text-amber-600 dark:text-amber-400">
                  {tPay('unallocatedCredit')}:{' '}
                  <strong>
                    {formatEgp(payment.unallocatedAmount, locale)}
                  </strong>
                </div>
              ) : null}
            </div>
          </div>

          {/* Settled Schedules Breakdown */}
          {payment.allocations.length > 0 ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">
                {tPay('settledSchedules')}
              </h2>
              <div className="overflow-hidden rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tSched('rentalPeriod')}</TableHead>
                      <TableHead>{tSched('dueDate')}</TableHead>
                      <TableHead>{tSched('amountDue')}</TableHead>
                      <TableHead className="text-end">
                        {tPay('allocatedAmount')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payment.allocations.map((alloc) => (
                      <TableRow
                        key={alloc.id}
                        className={
                          alloc.isReversed ? 'opacity-50 line-through' : undefined
                        }
                      >
                        <TableCell className="text-xs tabular-nums">
                          {formatCairoDate(alloc.periodStart, locale)} →{' '}
                          {formatCairoDate(alloc.periodEnd, locale)}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {formatCairoDate(alloc.dueDate, locale)}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {formatEgp(alloc.scheduleAmountDue, locale)}
                        </TableCell>
                        <TableCell className="text-end font-semibold tabular-nums">
                          {formatEgp(alloc.allocatedAmount, locale)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}

          {payment.notes ? (
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-muted-foreground">
                {tCommon('notes')}
              </p>
              <p>{payment.notes}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
