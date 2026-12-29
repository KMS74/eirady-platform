'use client';

import * as React from 'react';
import {
  RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
  RENT_SCHEDULE_PAGE_SIZE_OPTIONS,
  RentEscalationType,
  type PaginationMeta,
  type RentScheduleDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FilePenLine,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  LeaseStatusBadge,
  RentScheduleStatusBadge,
} from '@/components/leases/status-badges';
import { AttachmentPreviewDialog } from '@/components/ui/attachment-preview-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { LeaseInspectionsTab } from '@/features/inspections/lease-inspections-tab';
import { EntityMaintenanceCard } from '@/features/maintenance/entity-maintenance-card';
import { DeleteLeaseDialog } from '@/features/leases/delete-lease-dialog';
import { EditLeaseDialog } from '@/features/leases/edit-lease-dialog';
import {
  useActivateLease,
  useLeaseDetail,
  useReverseDeposit,
} from '@/features/leases/hooks';
import {
  AmendRentDialog,
  RecordDepositDialog,
  TerminateLeaseDialog,
} from '@/features/leases/lease-action-dialogs';
import { RecordPaymentDialog } from '@/features/payments/record-payment-dialog';
import { EditScheduleDialog } from '@/features/rent-schedules/edit-schedule-dialog';
import { useRentSchedules } from '@/features/rent-schedules/hooks';
import { RollbackPaymentDialog } from '@/features/rent-schedules/rollback-payment-dialog';
import { ScheduleHistoryDialog } from '@/features/rent-schedules/schedule-history-dialog';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatDateRange, formatEgp } from '@/lib/utils';

export default function LeaseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leaseId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tLeases = useTranslations('leases');
  const tPay = useTranslations('payments');
  const tExp = useTranslations('expenses');
  const tSched = useTranslations('rentSchedules');
  const tCommon = useTranslations('common');

  const { data: lease, isLoading, isError, refetch } = useLeaseDetail(leaseId);
  const activateMutation = useActivateLease();
  const reverseDepositMutation = useReverseDeposit();

  const [amendOpen, setAmendOpen] = React.useState(false);
  const [terminateOpen, setTerminateOpen] = React.useState(false);
  const [depositOpen, setDepositOpen] = React.useState(false);
  const [paymentOpen, setPaymentOpen] = React.useState(false);
  const [editLeaseOpen, setEditLeaseOpen] = React.useState(false);
  const [deleteLeaseOpen, setDeleteLeaseOpen] = React.useState(false);
  const [contractPreviewOpen, setContractPreviewOpen] = React.useState(false);
  const [editingSchedule, setEditingSchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [historySchedule, setHistorySchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [rollbackPaymentSchedule, setRollbackPaymentSchedule] =
    React.useState<RentScheduleDto | null>(null);
  const [schedulesPage, setSchedulesPage] = React.useState(1);
  const [schedulesLimit, setSchedulesLimit] = React.useState<number>(
    RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
  );
  const [activeTab, setActiveTab] = React.useState<string>('schedules');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (
      tabParam === 'schedules' ||
      tabParam === 'deposits' ||
      tabParam === 'amendments' ||
      tabParam === 'inspections'
    ) {
      setActiveTab(tabParam);
    }
  }, []);
  const [depositsPage, setDepositsPage] = React.useState(1);
  const [depositsLimit, setDepositsLimit] = React.useState<number>(
    RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
  );
  const [amendmentsPage, setAmendmentsPage] = React.useState(1);
  const [amendmentsLimit, setAmendmentsLimit] = React.useState<number>(
    RENT_SCHEDULE_DEFAULT_PAGE_SIZE,
  );

  const schedulesQuery = useRentSchedules(
    {
      leaseId,
      page: schedulesPage,
      limit: schedulesLimit,
    },
    { enabled: Boolean(leaseId) },
  );

  const paginatedSchedules = schedulesQuery.data?.data ?? [];
  const schedulesMeta = schedulesQuery.data?.meta;
  const totalSchedulesCount =
    schedulesMeta?.total ?? lease?.policy.scheduleCount ?? 0;

  const allDeposits = React.useMemo(
    () => lease?.depositTransactions ?? [],
    [lease?.depositTransactions],
  );
  const depositsMeta: PaginationMeta = React.useMemo(() => {
    const total = allDeposits.length;
    const totalPages = Math.max(1, Math.ceil(total / depositsLimit));
    const safePage = Math.min(Math.max(1, depositsPage), totalPages);
    return { page: safePage, limit: depositsLimit, total, totalPages };
  }, [allDeposits.length, depositsLimit, depositsPage]);
  const paginatedDeposits = React.useMemo(() => {
    const start = (depositsMeta.page - 1) * depositsLimit;
    return allDeposits.slice(start, start + depositsLimit);
  }, [allDeposits, depositsMeta.page, depositsLimit]);

  const allAmendments = React.useMemo(
    () => lease?.rentAmendments ?? [],
    [lease?.rentAmendments],
  );
  const amendmentsMeta: PaginationMeta = React.useMemo(() => {
    const total = allAmendments.length;
    const totalPages = Math.max(1, Math.ceil(total / amendmentsLimit));
    const safePage = Math.min(Math.max(1, amendmentsPage), totalPages);
    return { page: safePage, limit: amendmentsLimit, total, totalPages };
  }, [allAmendments.length, amendmentsLimit, amendmentsPage]);
  const paginatedAmendments = React.useMemo(() => {
    const start = (amendmentsMeta.page - 1) * amendmentsLimit;
    return allAmendments.slice(start, start + amendmentsLimit);
  }, [allAmendments, amendmentsMeta.page, amendmentsLimit]);
  const [reversingDepositId, setReversingDepositId] = React.useState<
    string | null
  >(null);

  const contractPreviewTarget = lease?.contractAttachment
    ? {
        id: lease.contractAttachment.id,
        name: lease.contractAttachment.originalName,
        mimeType: lease.contractAttachment.mimeType,
        sizeBytes: lease.contractAttachment.sizeBytes,
        previewUrl: lease.contractAttachment.downloadUrl ?? undefined,
        downloadUrl: lease.contractAttachment.downloadUrl ?? undefined,
      }
    : null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !lease) {
    return (
      <Card>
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

  const handleActivate = async () => {
    try {
      await activateMutation.mutateAsync(lease.id);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleConfirmReverseDeposit = async (reason: string) => {
    if (!reversingDepositId) {
      return;
    }
    try {
      await reverseDepositMutation.mutateAsync({
        leaseId: lease.id,
        depositId: reversingDepositId,
        reason,
      });
      setReversingDepositId(null);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Lifecycle Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/leases"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{tCommon('back')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              <bdi>{lease.tenantName}</bdi> — <bdi>{lease.unitNumber}</bdi>
            </h1>
            <LeaseStatusBadge status={lease.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            <bdi>{lease.propertyName}</bdi> —{' '}
            <bdi className="tabular-nums">
              {formatDateRange(lease.startDate, lease.endDate, locale)}
            </bdi>{' '}
            —{' '}
            <bdi className="font-semibold text-foreground tabular-nums">
              {formatEgp(
                lease.escalationSummary?.currentRent ?? lease.monthlyRent,
                locale,
              )}
            </bdi>
          </p>
          {lease.escalationType !== RentEscalationType.NONE &&
          lease.escalationValue ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge
                variant="neutral"
                className="gap-1.5 border-brand/25 bg-brand-subtle/60 text-brand"
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>
                  {lease.escalationType === RentEscalationType.PERCENT
                    ? tLeases('escalation.badgePercent', {
                        value: Number(lease.escalationValue),
                        months: lease.escalationIntervalMonths,
                      })
                    : tLeases('escalation.badgeFixed', {
                        amount: formatEgp(lease.escalationValue, locale),
                        months: lease.escalationIntervalMonths,
                      })}
                </span>
              </Badge>
              {lease.escalationSummary?.nextIncreaseDate &&
              lease.escalationSummary?.nextRent ? (
                <Badge variant="neutral" className="tabular-nums">
                  {tLeases('escalation.nextIncreaseBadge', {
                    date: formatCairoDate(
                      lease.escalationSummary.nextIncreaseDate,
                      locale,
                    ),
                    amount: formatEgp(lease.escalationSummary.nextRent, locale),
                  })}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditLeaseOpen(true)}
          >
            <Pencil className="h-4 w-4" />
            <span>{tCommon('edit')}</span>
          </Button>

          {lease.contractAttachment ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setContractPreviewOpen(true)}
            >
              <Eye className="h-4 w-4" />
              <span>{tLeases('downloadContract')}</span>
            </Button>
          ) : null}

          {lease.status === 'DRAFT' ? (
            <Button
              size="sm"
              disabled={activateMutation.isPending}
              onClick={() => void handleActivate()}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{tLeases('activateLease')}</span>
            </Button>
          ) : null}

          {lease.status === 'ACTIVE' ? (
            <>
              <Button size="sm" onClick={() => setPaymentOpen(true)}>
                <Wallet className="h-4 w-4" />
                <span>{tPay('recordPayment')}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAmendOpen(true)}
              >
                <FilePenLine className="h-4 w-4" />
                <span>{tLeases('amendRent')}</span>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setTerminateOpen(true)}
              >
                <Ban className="h-4 w-4" />
                <span>{tLeases('terminateLease')}</span>
              </Button>
            </>
          ) : null}

          <Tooltip>
            <TooltipTrigger render={<span className="inline-flex" />}>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={!lease.policy.canDelete}
                aria-label={tCommon('delete')}
                onClick={() => setDeleteLeaseOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {lease.policy.canDelete
                ? tCommon('delete')
                : lease.policy.deleteBlockedReason
                  ? localizeApiError(
                      new Error(lease.policy.deleteBlockedReason),
                      locale,
                    )
                  : tLeases('delete.blockedFallback')}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Lease Financial Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tLeases('totalExpected')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-display text-xl font-bold tabular-nums">
              {formatEgp(lease.totalExpectedRent, locale)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tLeases('totalAllocated')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatEgp(lease.totalCollectedAllocations, locale)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tLeases('dueOutstanding')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={
                Number(lease.dueToDateOutstanding) > 0
                  ? 'font-display text-xl font-bold text-red-600 dark:text-red-400 tabular-nums'
                  : 'font-display text-xl font-bold tabular-nums'
              }
            >
              {formatEgp(lease.dueToDateOutstanding, locale)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tLeases('unallocatedCredit')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatEgp(lease.unallocatedCredit, locale)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Contract Financial Workspace */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="w-full overflow-x-auto sm:w-auto">
            <TabsTrigger value="schedules">
              <CalendarClock className="h-4 w-4" />
              <span>{tLeases('schedulesSection')}</span>
              <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                {totalSchedulesCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="deposits">
              <Shield className="h-4 w-4" />
              <span>{tLeases('depositAgreed')}</span>
              <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                {lease.depositTransactions.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="amendments">
              <FilePenLine className="h-4 w-4" />
              <span>{tLeases('amendmentsSection')}</span>
              <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                {lease.rentAmendments.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="inspections">
              <ClipboardCheck className="h-4 w-4" />
              <span>{tLeases('inspectionsTab')}</span>
            </TabsTrigger>
          </TabsList>

          <Button
            size="sm"
            variant="outline"
            className="w-full shrink-0 sm:w-auto"
            onClick={() => setDepositOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>{tLeases('recordDeposit')}</span>
          </Button>
        </div>

        {/* Tab 1: Monthly Rent Schedules (Server-Side Paginated) */}
        <TabsContent value="schedules">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              {schedulesQuery.isLoading ? (
                <div className="space-y-3 p-4">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : paginatedSchedules.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  {tSched('emptyDescription')}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tSched('rentalPeriod')}</TableHead>
                      <TableHead>{tSched('dueDate')}</TableHead>
                      <TableHead>{tSched('amountDue')}</TableHead>
                      <TableHead>{tSched('allocatedAmount')}</TableHead>
                      <TableHead>{tSched('outstandingAmount')}</TableHead>
                      <TableHead>{tSched('status')}</TableHead>
                      <TableHead className="text-end">
                        {tCommon('actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedSchedules.map((sched) => (
                      <TableRow
                        key={sched.id}
                        className={sched.isVoided ? 'opacity-55' : undefined}
                      >
                        <TableCell className="whitespace-nowrap text-xs tabular-nums">
                          {formatDateRange(
                            sched.periodStart,
                            sched.periodEnd,
                            locale,
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatCairoDate(sched.dueDate, locale)}
                        </TableCell>
                        <TableCell className="font-medium tabular-nums">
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
                            {!sched.isVoided &&
                            Number(sched.allocatedAmount) > 0 ? (
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      aria-label={tSched(
                                        'paymentRollback.action',
                                      )}
                                      onClick={() =>
                                        setRollbackPaymentSchedule(sched)
                                      }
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
                                <TooltipContent>
                                  {tCommon('edit')}
                                </TooltipContent>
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
              )}
              {schedulesMeta && schedulesMeta.total > 0 ? (
                <DataTablePagination
                  meta={schedulesMeta}
                  page={schedulesPage}
                  limit={schedulesLimit}
                  isFetching={schedulesQuery.isFetching}
                  pageSizeOptions={RENT_SCHEDULE_PAGE_SIZE_OPTIONS}
                  onPageChange={setSchedulesPage}
                  onLimitChange={(nextLimit) => {
                    setSchedulesLimit(nextLimit);
                    setSchedulesPage(1);
                  }}
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Security Deposit Ledger */}
        <TabsContent value="deposits" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs text-muted-foreground">
                  {tLeases('depositAgreed')}
                </CardTitle>
              </CardHeader>
              <CardContent className="font-display font-bold tabular-nums">
                {formatEgp(lease.depositSummary.agreedDeposit, locale)}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs text-muted-foreground">
                  {tLeases('depositCollected')}
                </CardTitle>
              </CardHeader>
              <CardContent className="font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatEgp(lease.depositSummary.collectedAmount, locale)}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs text-muted-foreground">
                  {tLeases('depositDeducted')}
                </CardTitle>
              </CardHeader>
              <CardContent className="font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatEgp(lease.depositSummary.deductedAmount, locale)}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs text-muted-foreground">
                  {tLeases('depositRefunded')}
                </CardTitle>
              </CardHeader>
              <CardContent className="font-display font-bold tabular-nums">
                {formatEgp(lease.depositSummary.refundedAmount, locale)}
              </CardContent>
            </Card>

            <Card className="border-brand/40 bg-brand-subtle/40">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs text-foreground">
                  {tLeases('depositHeld')}
                </CardTitle>
              </CardHeader>
              <CardContent className="font-display font-bold text-foreground tabular-nums">
                {formatEgp(lease.depositSummary.heldBalance, locale)}
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardContent className="p-0">
              {lease.depositTransactions.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  {tLeases('noDeposits')}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tLeases('transactionDate')}</TableHead>
                      <TableHead>{tLeases('depositType')}</TableHead>
                      <TableHead>{tExp('amount')}</TableHead>
                      <TableHead>{tLeases('paymentMethod')}</TableHead>
                      <TableHead>{tCommon('notes')}</TableHead>
                      <TableHead className="text-end">
                        {tCommon('actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedDeposits.map((dt) => (
                      <TableRow
                        key={dt.id}
                        className={
                          dt.status === 'REVERSED'
                            ? 'opacity-50 line-through'
                            : undefined
                        }
                      >
                        <TableCell className="tabular-nums">
                          {formatCairoDate(dt.transactionDate, locale)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              dt.type === 'COLLECTION'
                                ? 'positive'
                                : dt.type === 'DEDUCTION'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {tLeases(`depositTypes.${dt.type}`)}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatEgp(dt.amount, locale)}
                        </TableCell>
                        <TableCell>
                          {dt.paymentMethod
                            ? tLeases(`paymentMethods.${dt.paymentMethod}`)
                            : '—'}
                        </TableCell>
                        <TableCell className="max-w-[180px] text-xs text-muted-foreground sm:max-w-xs">
                          <div className="flex flex-col gap-1">
                            <span className="truncate">
                              {dt.status === 'REVERSED'
                                ? dt.reversalReason
                                : (dt.reason ?? dt.referenceNumber ?? '—')}
                            </span>
                            {dt.sourceInspectionId ? (
                              <Link
                                href={`/leases/${lease.id}/inspections/${dt.sourceInspectionId}`}
                                className="inline-flex w-fit items-center gap-1 text-[11px] font-medium text-brand hover:underline"
                              >
                                <ClipboardCheck className="size-3" />
                                <span>{tLeases('linkedInspectionEvidence')}</span>
                              </Link>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-end">
                          {dt.status === 'POSTED' ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    aria-label={tLeases('reverseDeposit')}
                                    onClick={() => setReversingDepositId(dt.id)}
                                  />
                                }
                              >
                                <RotateCcw className="h-4 w-4 text-destructive" />
                              </TooltipTrigger>
                              <TooltipContent>
                                {tLeases('reverseDeposit')}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Badge variant="destructive">
                              {tPay('statuses.REVERSED')}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {depositsMeta.total > 0 ? (
                <DataTablePagination
                  meta={depositsMeta}
                  page={depositsMeta.page}
                  limit={depositsLimit}
                  pageSizeOptions={RENT_SCHEDULE_PAGE_SIZE_OPTIONS}
                  onPageChange={setDepositsPage}
                  onLimitChange={(nextLimit) => {
                    setDepositsLimit(nextLimit);
                    setDepositsPage(1);
                  }}
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Rent Amendments & Automatic Escalation Timeline */}
        <TabsContent value="amendments" className="space-y-4">
          {lease.escalationType !== RentEscalationType.NONE &&
          lease.escalationSummary?.steps.length > 0 ? (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand" />
                  <CardTitle className="text-base">
                    {tLeases('escalation.timelineCardTitle')}
                  </CardTitle>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tLeases('escalation.timelineCardSubtitle')}
                </p>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        {tLeases('escalation.timelinePeriod')}
                      </TableHead>
                      <TableHead>
                        {tLeases('escalation.timelineSource')}
                      </TableHead>
                      <TableHead>{tLeases('previousRent')}</TableHead>
                      <TableHead>
                        {tLeases('escalation.timelineMonthlyRent')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lease.escalationSummary.steps.map((step) => (
                      <TableRow key={`${step.stepIndex}-${step.effectiveFrom}`}>
                        <TableCell className="tabular-nums">
                          {formatDateRange(
                            step.effectiveFrom,
                            step.periodEnd,
                            locale,
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="neutral"
                            className={
                              step.source === 'ESCALATION'
                                ? 'border-brand/25 bg-brand-subtle/60 text-brand'
                                : step.source === 'AMENDMENT'
                                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                  : undefined
                            }
                          >
                            {tLeases(`escalation.sources.${step.source}`)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {step.previousRent
                            ? formatEgp(step.previousRent, locale)
                            : '—'}
                        </TableCell>
                        <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatEgp(step.monthlyRent, locale)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}

          <Card className="overflow-hidden">
            <CardContent className="p-0">
              {lease.rentAmendments.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  {tLeases('noAmendments')}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tLeases('effectivePeriod')}</TableHead>
                      <TableHead>{tLeases('previousRent')}</TableHead>
                      <TableHead>{tLeases('newMonthlyRent')}</TableHead>
                      <TableHead>{tLeases('reason')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAmendments.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="tabular-nums">
                          {formatCairoDate(a.effectiveFromPeriodStart, locale)}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatEgp(a.previousRent, locale)}
                        </TableCell>
                        <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatEgp(a.newRent, locale)}
                        </TableCell>
                        <TableCell className="text-sm">{a.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {amendmentsMeta.total > 0 ? (
                <DataTablePagination
                  meta={amendmentsMeta}
                  page={amendmentsMeta.page}
                  limit={amendmentsLimit}
                  pageSizeOptions={RENT_SCHEDULE_PAGE_SIZE_OPTIONS}
                  onPageChange={setAmendmentsPage}
                  onLimitChange={(nextLimit) => {
                    setAmendmentsLimit(nextLimit);
                    setAmendmentsPage(1);
                  }}
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Move-in / Move-out Unit Inspections */}
        <TabsContent value="inspections">
          <LeaseInspectionsTab lease={lease} />
        </TabsContent>
      </Tabs>

      <EntityMaintenanceCard
        propertyId={lease.propertyId}
        unitId={lease.unitId}
        leaseId={lease.id}
      />

      <EditLeaseDialog
        open={editLeaseOpen}
        onOpenChange={setEditLeaseOpen}
        leaseId={lease.id}
        initialLease={lease}
      />
      <DeleteLeaseDialog
        open={deleteLeaseOpen}
        onOpenChange={setDeleteLeaseOpen}
        leaseId={lease.id}
        initialLease={lease}
        onDeleted={() => router.push('/leases')}
      />
      <AmendRentDialog
        open={amendOpen}
        onOpenChange={setAmendOpen}
        lease={lease}
      />
      <TerminateLeaseDialog
        open={terminateOpen}
        onOpenChange={setTerminateOpen}
        lease={lease}
      />
      <RecordDepositDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        leaseId={lease.id}
      />
      <RecordPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        defaultLeaseId={lease.id}
        defaultAmount={
          Number(lease.dueToDateOutstanding) > 0
            ? Number(lease.dueToDateOutstanding)
            : Number(lease.monthlyRent)
        }
      />
      <EditScheduleDialog
        open={Boolean(editingSchedule)}
        onOpenChange={(open) => {
          if (!open) setEditingSchedule(null);
        }}
        schedule={editingSchedule}
      />
      <ScheduleHistoryDialog
        open={Boolean(historySchedule)}
        onOpenChange={(open) => {
          if (!open) setHistorySchedule(null);
        }}
        schedule={historySchedule}
      />
      <RollbackPaymentDialog
        open={Boolean(rollbackPaymentSchedule)}
        onOpenChange={(open) => {
          if (!open) setRollbackPaymentSchedule(null);
        }}
        schedule={rollbackPaymentSchedule}
      />
      <ConfirmActionDialog
        open={Boolean(reversingDepositId)}
        onOpenChange={(open) => {
          if (!open) setReversingDepositId(null);
        }}
        title={tLeases('reverseDeposit')}
        description={tLeases('depositsSection')}
        confirmLabel={tLeases('reverseDeposit')}
        destructive
        requireReason
        reasonLabel={tLeases('reason')}
        loading={reverseDepositMutation.isPending}
        onConfirm={handleConfirmReverseDeposit}
      />
      <AttachmentPreviewDialog
        open={contractPreviewOpen && Boolean(contractPreviewTarget)}
        onOpenChange={setContractPreviewOpen}
        attachment={contractPreviewTarget}
      />
    </div>
  );
}
