'use client';

import * as React from 'react';
import {
  RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
  RENT_SCHEDULE_PAGE_SIZE_OPTIONS,
  RentScheduleStatus,
  type RentScheduleDto,
  type SupportedLocale,
} from '@eirady/shared';
import { CalendarClock, History, Pencil, RotateCcw, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { DatePicker } from '@/components/ui/date-picker';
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
import { useProperties } from '@/features/properties/hooks';
import { RecordPaymentDialog } from '@/features/payments/record-payment-dialog';
import { EditScheduleDialog } from '@/features/rent-schedules/edit-schedule-dialog';
import { RollbackPaymentDialog } from '@/features/rent-schedules/rollback-payment-dialog';
import { ScheduleHistoryDialog } from '@/features/rent-schedules/schedule-history-dialog';
import { useRentSchedules } from '@/features/rent-schedules/hooks';
import { usePagination } from '@/hooks/use-pagination';
import { formatCairoDate, formatDateRange, formatEgp } from '@/lib/utils';

export default function RentSchedulesPage() {
  const tSched = useTranslations('rentSchedules');
  const tPay = useTranslations('payments');
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const searchParams = useSearchParams();
  const initialStatusParam = searchParams.get('status');
  const validInitialStatus: RentScheduleStatus | '' =
    initialStatusParam &&
    Object.values(RentScheduleStatus).includes(
      initialStatusParam as RentScheduleStatus,
    )
      ? (initialStatusParam as RentScheduleStatus)
      : '';
  const initialOverdueOnly = searchParams.get('overdueOnly') === 'true';

  const { page, limit, setPage, setLimit, resetPage } = usePagination({
    defaultLimit: RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
    allowedLimits: RENT_SCHEDULE_PAGE_SIZE_OPTIONS,
  });
  const [propertyId, setPropertyId] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<
    RentScheduleStatus | ''
  >(validInitialStatus);
  const [overdueOnly, setOverdueOnly] = React.useState(initialOverdueOnly);

  React.useEffect(() => {
    const paramStatus = searchParams.get('status');
    const nextStatus: RentScheduleStatus | '' =
      paramStatus &&
      Object.values(RentScheduleStatus).includes(
        paramStatus as RentScheduleStatus,
      )
        ? (paramStatus as RentScheduleStatus)
        : '';
    const nextOverdue = searchParams.get('overdueOnly') === 'true';
    if (paramStatus !== null || searchParams.get('overdueOnly') !== null) {
      setStatusFilter(nextStatus);
      setOverdueOnly(nextOverdue);
      resetPage();
    }
  }, [searchParams, resetPage]);
  const [fromDueDate, setFromDueDate] = React.useState('');
  const [toDueDate, setToDueDate] = React.useState('');
  const [editingSchedule, setEditingSchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [historySchedule, setHistorySchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [rollbackPaymentSchedule, setRollbackPaymentSchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [payingSchedule, setPayingSchedule] =
    React.useState<RentScheduleDto | null>(null);

  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const schedulesQuery = useRentSchedules({
    propertyId: propertyId || undefined,
    status: statusFilter || undefined,
    overdueOnly: overdueOnly || undefined,
    fromDueDate: fromDueDate || undefined,
    toDueDate: toDueDate || undefined,
    page,
    limit,
  });

  const properties = propertiesQuery.data?.data ?? [];
  const schedules = schedulesQuery.data?.data ?? [];
  const meta = schedulesQuery.data?.meta;

  const totals = {
    expected: Number(schedulesQuery.data?.summary?.expectedAmount ?? 0),
    allocated: Number(schedulesQuery.data?.summary?.allocatedAmount ?? 0),
    outstanding: Number(schedulesQuery.data?.summary?.outstandingAmount ?? 0),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {tSched('title')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tSched('subtitle')}
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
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
            __all__: `${tSched('status')}: ${tCommon('all')}`,
            OVERDUE: tSched('statuses.OVERDUE'),
            PARTIALLY_PAID: tSched('statuses.PARTIALLY_PAID'),
            DUE: tSched('statuses.DUE'),
            UPCOMING: tSched('statuses.UPCOMING'),
            PAID: tSched('statuses.PAID'),
            VOIDED: tSched('statuses.VOIDED'),
          }}
          value={statusFilter || '__all__'}
          onValueChange={(v) => {
            setStatusFilter(
              !v || v === '__all__' ? '' : (v as RentScheduleStatus),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tSched('status')}: {tCommon('all')}
            </SelectItem>
            <SelectItem value="OVERDUE">
              {tSched('statuses.OVERDUE')}
            </SelectItem>
            <SelectItem value="PARTIALLY_PAID">
              {tSched('statuses.PARTIALLY_PAID')}
            </SelectItem>
            <SelectItem value="DUE">{tSched('statuses.DUE')}</SelectItem>
            <SelectItem value="UPCOMING">
              {tSched('statuses.UPCOMING')}
            </SelectItem>
            <SelectItem value="PAID">{tSched('statuses.PAID')}</SelectItem>
            <SelectItem value="VOIDED">{tSched('statuses.VOIDED')}</SelectItem>
          </SelectContent>
        </Select>

        <DatePicker
          value={fromDueDate}
          onChange={(val) => {
            setFromDueDate(val);
            resetPage();
          }}
          placeholder={tSched('fromDueDate')}
          aria-label={tSched('fromDueDate')}
          max={toDueDate || undefined}
          clearable
        />

        <DatePicker
          value={toDueDate}
          onChange={(val) => {
            setToDueDate(val);
            resetPage();
          }}
          placeholder={tSched('toDueDate')}
          aria-label={tSched('toDueDate')}
          min={fromDueDate || undefined}
          clearable
        />

        <div className="flex items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 sm:col-span-2 xl:col-span-1">
          <label
            htmlFor="overdue-only-switch"
            className="cursor-pointer text-xs font-medium"
          >
            {tSched('overdueOnly')}
          </label>
          <Switch
            id="overdue-only-switch"
            checked={overdueOnly}
            onCheckedChange={(checked) => {
              setOverdueOnly(checked);
              resetPage();
            }}
          />
        </div>
      </div>

      {/* Filtered Totals */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tSched('filteredExpected')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold tabular-nums">
            {formatEgp(totals.expected, locale)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tSched('filteredAllocated')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatEgp(totals.allocated, locale)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tSched('filteredOutstanding')}
            </CardTitle>
          </CardHeader>
          <CardContent
            className={
              totals.outstanding > 0
                ? 'font-display text-xl font-bold text-red-600 dark:text-red-400 tabular-nums'
                : 'font-display text-xl font-bold tabular-nums'
            }
          >
            {formatEgp(totals.outstanding, locale)}
          </CardContent>
        </Card>
      </div>

      {/* Schedules Table */}
      {schedulesQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : schedulesQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void schedulesQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : schedules.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <CalendarClock className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tSched('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tSched('emptyDescription')}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tSched('dueDate')}</TableHead>
                <TableHead>{tLeases('tenant')}</TableHead>
                <TableHead>
                  {tLeases('property')} / {tLeases('unit')}
                </TableHead>
                <TableHead>{tSched('amountDue')}</TableHead>
                <TableHead>{tSched('allocatedAmount')}</TableHead>
                <TableHead>{tSched('outstandingAmount')}</TableHead>
                <TableHead>{tSched('status')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                schedulesQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {schedules.map((sched) => (
                <TableRow
                  key={sched.id}
                  className={sched.isVoided ? 'opacity-55' : undefined}
                >
                  <TableCell className="whitespace-nowrap tabular-nums">
                    <div className="font-medium">
                      {formatCairoDate(sched.dueDate, locale)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateRange(
                        sched.periodStart,
                        sched.periodEnd,
                        locale,
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/leases/${sched.leaseId}`}
                      className="font-semibold hover:text-brand hover:underline"
                    >
                      {sched.tenantName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{sched.unitNumber}</div>
                    <div className="text-xs text-muted-foreground">
                      {sched.propertyName}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatEgp(sched.amountDue, locale)}
                  </TableCell>
                  <TableCell className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatEgp(sched.allocatedAmount, locale)}
                  </TableCell>
                  <TableCell
                    className={
                      Number(sched.outstandingAmount) > 0
                        ? 'font-semibold text-red-600 dark:text-red-400 tabular-nums'
                        : 'tabular-nums'
                    }
                  >
                    {formatEgp(sched.outstandingAmount, locale)}
                  </TableCell>
                  <TableCell>
                    <RentScheduleStatusBadge
                      status={sched.status}
                      isOverdueRemainder={sched.isOverdueRemainder}
                    />
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      {!sched.isVoided && Number(sched.outstandingAmount) > 0 ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tPay('recordPayment')}
                                onClick={() => setPayingSchedule(sched)}
                              />
                            }
                          >
                            <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          </TooltipTrigger>
                          <TooltipContent>
                            {tPay('recordPayment')}
                          </TooltipContent>
                        </Tooltip>
                      ) : null}
                      {!sched.isVoided && Number(sched.allocatedAmount) > 0 ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tSched('paymentRollback.action')}
                                onClick={() => setRollbackPaymentSchedule(sched)}
                              />
                            }
                          >
                            <RotateCcw className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          </TooltipTrigger>
                          <TooltipContent>
                            {tSched('paymentRollback.action')}
                          </TooltipContent>
                        </Tooltip>
                      ) : null}
                      {!sched.isVoided ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tCommon('edit')}
                                onClick={() => setEditingSchedule(sched)}
                              />
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('edit')}</TooltipContent>
                        </Tooltip>
                      ) : null}
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={tSched('history.action')}
                              onClick={() => setHistorySchedule(sched)}
                            />
                          }
                        >
                          <History className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>
                          {tSched('history.action')}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <DataTablePagination
            meta={meta}
            page={page}
            limit={limit}
            pageSizeOptions={RENT_SCHEDULE_PAGE_SIZE_OPTIONS}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={schedulesQuery.isFetching}
          />
        </Card>
      )}

      <EditScheduleDialog
        open={Boolean(editingSchedule)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingSchedule(null);
          }
        }}
        schedule={editingSchedule}
      />
      <ScheduleHistoryDialog
        open={Boolean(historySchedule)}
        onOpenChange={(open) => {
          if (!open) {
            setHistorySchedule(null);
          }
        }}
        schedule={historySchedule}
      />
      <RollbackPaymentDialog
        open={Boolean(rollbackPaymentSchedule)}
        onOpenChange={(open) => {
          if (!open) {
            setRollbackPaymentSchedule(null);
          }
        }}
        schedule={rollbackPaymentSchedule}
      />
      <RecordPaymentDialog
        open={Boolean(payingSchedule)}
        onOpenChange={(open) => {
          if (!open) {
            setPayingSchedule(null);
          }
        }}
        defaultLeaseId={payingSchedule?.leaseId}
        defaultAmount={
          payingSchedule ? Number(payingSchedule.outstandingAmount) : undefined
        }
      />
    </div>
  );
}
