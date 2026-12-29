'use client';

import * as React from 'react';
import type {
  PaymentDto,
  PaymentMethod,
  SupportedLocale,
  TransactionStatus,
} from '@eirady/shared';
import {
  CheckCircle2,
  Coins,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AllocateCreditDialog } from '@/features/payments/allocate-credit-dialog';
import { usePayments, useReversePayment } from '@/features/payments/hooks';
import { RecordPaymentDialog } from '@/features/payments/record-payment-dialog';
import { useProperties } from '@/features/properties/hooks';
import { usePagination } from '@/hooks/use-pagination';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function PaymentsPage() {
  const tPay = useTranslations('payments');
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [propertyId, setPropertyId] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | ''>(
    '',
  );
  const [statusFilter, setStatusFilter] = React.useState<
    TransactionStatus | ''
  >('');
  const [hasCreditOnly, setHasCreditOnly] = React.useState(false);

  const [recordOpen, setRecordOpen] = React.useState(false);
  const [creditPayment, setCreditPayment] = React.useState<PaymentDto | null>(
    null,
  );
  const [reversingPayment, setReversingPayment] =
    React.useState<PaymentDto | null>(null);

  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const paymentsQuery = usePayments({
    propertyId: propertyId || undefined,
    paymentMethod: paymentMethod || undefined,
    status: statusFilter || undefined,
    hasUnallocatedCredit: hasCreditOnly || undefined,
    search: search.trim() || undefined,
    page,
    limit,
  });
  const reverseMutation = useReversePayment();

  const properties = propertiesQuery.data?.data ?? [];
  const payments = paymentsQuery.data?.data ?? [];
  const meta = paymentsQuery.data?.meta;

  const totals = {
    collected: Number(paymentsQuery.data?.summary?.collectedAmount ?? 0),
    allocated: Number(paymentsQuery.data?.summary?.allocatedAmount ?? 0),
    unallocated: Number(paymentsQuery.data?.summary?.unallocatedAmount ?? 0),
  };

  const handleConfirmReverse = async (reason: string) => {
    if (!reversingPayment) return;
    try {
      await reverseMutation.mutateAsync({
        paymentId: reversingPayment.id,
        reason,
      });
      setReversingPayment(null);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {tPay('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tPay('subtitle')}
          </p>
        </div>

        <Button onClick={() => setRecordOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>{tPay('recordPayment')}</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="relative sm:col-span-2 xl:col-span-1">
          <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            placeholder={tCommon('search')}
            className="ps-9"
          />
        </div>

        <Select
          items={{
            __all__: `${tLeases('property')}: ${tCommon('all')}`,
            ...Object.fromEntries(properties.map((p) => [p.id, p.name])),
          }}
          value={propertyId || '__all__'}
          onValueChange={(v) => {
            setPropertyId(!v || v === '__all__' ? '' : v);
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tLeases('property')}: {tCommon('all')}
            </SelectItem>
            {properties.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: `${tPay('paymentMethod')}: ${tCommon('all')}`,
            INSTAPAY: tLeases('paymentMethods.INSTAPAY'),
            CASH: tLeases('paymentMethods.CASH'),
            BANK_TRANSFER: tLeases('paymentMethods.BANK_TRANSFER'),
            OTHER: tLeases('paymentMethods.OTHER'),
          }}
          value={paymentMethod || '__all__'}
          onValueChange={(v) => {
            setPaymentMethod(
              !v || v === '__all__' ? '' : (v as PaymentMethod),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tPay('paymentMethod')}: {tCommon('all')}
            </SelectItem>
            <SelectItem value="INSTAPAY">
              {tLeases('paymentMethods.INSTAPAY')}
            </SelectItem>
            <SelectItem value="CASH">
              {tLeases('paymentMethods.CASH')}
            </SelectItem>
            <SelectItem value="BANK_TRANSFER">
              {tLeases('paymentMethods.BANK_TRANSFER')}
            </SelectItem>
            <SelectItem value="OTHER">
              {tLeases('paymentMethods.OTHER')}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: tCommon('all'),
            POSTED: tPay('statuses.POSTED'),
            REVERSED: tPay('statuses.REVERSED'),
          }}
          value={statusFilter || '__all__'}
          onValueChange={(v) => {
            setStatusFilter(
              !v || v === '__all__' ? '' : (v as TransactionStatus),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{tCommon('all')}</SelectItem>
            <SelectItem value="POSTED">{tPay('statuses.POSTED')}</SelectItem>
            <SelectItem value="REVERSED">
              {tPay('statuses.REVERSED')}
            </SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2">
          <label
            htmlFor="has-credit-switch"
            className="cursor-pointer text-xs font-medium"
          >
            {tPay('hasCreditOnly')}
          </label>
          <Switch
            id="has-credit-switch"
            checked={hasCreditOnly}
            onCheckedChange={(checked) => {
              setHasCreditOnly(checked);
              resetPage();
            }}
          />
        </div>
      </div>

      {/* Live Summary Totals */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tPay('filteredCollected')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatEgp(totals.collected, locale)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tPay('filteredAllocated')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold tabular-nums">
            {formatEgp(totals.allocated, locale)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tPay('filteredUnallocated')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatEgp(totals.unallocated, locale)}
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      {paymentsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : paymentsQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void paymentsQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : payments.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Wallet className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tPay('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tPay('emptyDescription')}
            </p>
            <Button size="sm" onClick={() => setRecordOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>{tPay('recordPayment')}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tPay('paymentDate')}</TableHead>
                <TableHead>{tLeases('tenant')}</TableHead>
                <TableHead>
                  {tLeases('property')} / {tLeases('unit')}
                </TableHead>
                <TableHead>{tPay('amount')}</TableHead>
                <TableHead>{tPay('paymentMethod')}</TableHead>
                <TableHead>{tPay('unallocatedCredit')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                paymentsQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {payments.map((payment) => {
                const isReversed = payment.status === 'REVERSED';
                const hasCredit =
                  !isReversed && Number(payment.unallocatedAmount) > 0;

                return (
                  <TableRow
                    key={payment.id}
                    className={isReversed ? 'opacity-55' : undefined}
                  >
                    <TableCell className="tabular-nums">
                      <div className="font-medium">
                        {formatCairoDate(payment.paymentDate, locale)}
                      </div>
                      {payment.referenceNumber ? (
                        <div>
                          <span
                            className="inline-block font-mono text-xs text-muted-foreground"
                            dir="ltr"
                          >
                            {payment.referenceNumber}
                          </span>
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/leases/${payment.leaseId}`}
                        className="font-semibold hover:text-brand hover:underline"
                      >
                        {payment.tenantName}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isReversed ? (
                          <Badge variant="destructive">
                            <XCircle className="h-3 w-3" />
                            <span>{tPay('statuses.REVERSED')}</span>
                          </Badge>
                        ) : (
                          <>
                            <Badge variant="positive">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{tPay('statuses.POSTED')}</span>
                            </Badge>
                            {payment.receiptSharedAt ? (
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Badge
                                      variant="neutral"
                                      className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                    />
                                  }
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  <span>{tPay('share.sharedBadge')}</span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {tPay('share.lastSharedAt', {
                                    date: formatCairoDate(
                                      payment.receiptSharedAt.slice(0, 10),
                                      locale,
                                    ),
                                  })}
                                </TooltipContent>
                              </Tooltip>
                            ) : null}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{payment.unitNumber}</div>
                      <div className="text-xs text-muted-foreground">
                        {payment.propertyName}
                      </div>
                    </TableCell>
                    <TableCell
                      className={
                        isReversed
                          ? 'line-through tabular-nums'
                          : 'font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums'
                      }
                    >
                      {formatEgp(payment.amount, locale)}
                    </TableCell>
                    <TableCell>
                      {tLeases(`paymentMethods.${payment.paymentMethod}`)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {hasCredit ? (
                        <Badge variant="warning">
                          <Coins className="h-3 w-3" />
                          <span>
                            {formatEgp(payment.unallocatedAmount, locale)}
                          </span>
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                render={
                                  <Link
                                    href={`/payments/${payment.id}/receipt`}
                                  />
                                }
                                nativeButton={false}
                                variant="ghost"
                                size="sm"
                                aria-label={tPay('viewReceipt')}
                              />
                            }
                          >
                            <Printer className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{tPay('viewReceipt')}</TooltipContent>
                        </Tooltip>
                        {hasCredit ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCreditPayment(payment)}
                          >
                            {tPay('allocateCredit')}
                          </Button>
                        ) : null}
                        {!isReversed ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={tPay('reversePayment')}
                                  onClick={() => setReversingPayment(payment)}
                                />
                              }
                            >
                              <RotateCcw className="h-4 w-4 text-destructive" />
                            </TooltipTrigger>
                            <TooltipContent>
                              {tPay('reversePayment')}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <DataTablePagination
            meta={meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={paymentsQuery.isFetching}
          />
        </Card>
      )}

      <RecordPaymentDialog open={recordOpen} onOpenChange={setRecordOpen} />
      <AllocateCreditDialog
        open={Boolean(creditPayment)}
        onOpenChange={(open) => {
          if (!open) setCreditPayment(null);
        }}
        payment={creditPayment}
      />
      <ConfirmActionDialog
        open={Boolean(reversingPayment)}
        onOpenChange={(open) => {
          if (!open) setReversingPayment(null);
        }}
        title={tPay('reversePayment')}
        description={tPay('reverseDescription')}
        confirmLabel={tPay('reversePayment')}
        destructive
        requireReason
        reasonLabel={tLeases('reason')}
        loading={reverseMutation.isPending}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
}
