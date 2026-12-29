'use client';

import * as React from 'react';
import type {
  RentScheduleActiveAllocationDto,
  RentScheduleDto,
  RentSchedulePaymentRollbackMode,
  SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Coins,
  Loader2,
  RotateCcw,
  Square,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate, formatDateRange, formatEgp } from '@/lib/utils';
import {
  useRentScheduleAllocations,
  useRollbackRentSchedulePayment,
} from './hooks';

export function RollbackPaymentDialog({
  open,
  onOpenChange,
  schedule,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: RentScheduleDto | null;
}) {
  const tSched = useTranslations('rentSchedules');
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const tValidation = useTranslations('validation');
  const locale = useLocale() as SupportedLocale;

  const allocationsQuery = useRentScheduleAllocations(
    open && schedule ? schedule.id : null,
  );
  const rollbackMutation = useRollbackRentSchedulePayment();

  const [selectedAllocationIds, setSelectedAllocationIds] = React.useState<
    string[]
  >([]);
  const [mode, setMode] =
    React.useState<RentSchedulePaymentRollbackMode>('REVERSE_PAYMENT');
  const [reason, setReason] = React.useState('');

  const activeAllocations = React.useMemo(
    () => allocationsQuery.data?.activeAllocations ?? [],
    [allocationsQuery.data?.activeAllocations],
  );
  const liveSchedule = allocationsQuery.data?.schedule ?? schedule;

  // Initialize selection & smart default mode when data loads
  React.useEffect(() => {
    if (!open) {
      setSelectedAllocationIds([]);
      setMode('REVERSE_PAYMENT');
      setReason('');
      return;
    }

    const allIds = activeAllocations.map((a) => a.allocationId);
    setSelectedAllocationIds(allIds);

    const anySpansOtherSchedules = activeAllocations.some(
      (a) => a.otherAffectedSchedules.length > 0,
    );
    setMode(anySpansOtherSchedules ? 'UNALLOCATE_ONLY' : 'REVERSE_PAYMENT');
  }, [open, activeAllocations]);

  const selectedAllocations = React.useMemo(
    () =>
      activeAllocations.filter((a) =>
        selectedAllocationIds.includes(a.allocationId),
      ),
    [activeAllocations, selectedAllocationIds],
  );

  const selectedTotalAmount = React.useMemo(
    () =>
      selectedAllocations.reduce(
        (sum, a) => sum + Number(a.allocatedAmount || 0),
        0,
      ),
    [selectedAllocations],
  );

  const otherAffectedSchedules = React.useMemo(() => {
    const map = new Map<
      string,
      RentScheduleActiveAllocationDto['otherAffectedSchedules'][number]
    >();
    for (const alloc of selectedAllocations) {
      for (const other of alloc.otherAffectedSchedules) {
        if (!map.has(other.allocationId)) {
          map.set(other.allocationId, other);
        }
      }
    }
    return Array.from(map.values());
  }, [selectedAllocations]);

  if (!liveSchedule) {
    return null;
  }

  const toggleAllocation = (allocationId: string) => {
    setSelectedAllocationIds((prev) =>
      prev.includes(allocationId)
        ? prev.filter((id) => id !== allocationId)
        : [...prev, allocationId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAllocationIds.length === 0) {
      toast.error(tSched('paymentRollback.selectAtLeastOne'));
      return;
    }

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      toast.error(tValidation('auditReasonMin'));
      return;
    }

    try {
      await rollbackMutation.mutateAsync({
        id: liveSchedule.id,
        mode,
        allocationIds:
          selectedAllocationIds.length < activeAllocations.length
            ? selectedAllocationIds
            : undefined,
        reason: trimmedReason,
      });

      toast.success(
        mode === 'REVERSE_PAYMENT'
          ? tSched('paymentRollback.successReverseToast')
          : tSched('paymentRollback.successUnallocateToast'),
      );
      setReason('');
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const canSubmit =
    selectedAllocationIds.length > 0 &&
    reason.trim().length >= 3 &&
    !rollbackMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Glass Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-5 py-3.5 pe-12 text-start backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <RotateCcw className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-0.5 text-start">
              <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                {tSched('paymentRollback.title')}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {tSched('paymentRollback.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable Body */}
          <div className="dialog-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            {/* Schedule Summary Strip */}
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    {liveSchedule.tenantName} • {liveSchedule.unitNumber}
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {formatDateRange(
                      liveSchedule.periodStart,
                      liveSchedule.periodEnd,
                      locale,
                    )}{' '}
                    • {tSched('dueDate')}:{' '}
                    {formatCairoDate(liveSchedule.dueDate, locale)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-end">
                    <div className="font-display text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatEgp(liveSchedule.allocatedAmount, locale)}
                    </div>
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      / {formatEgp(liveSchedule.amountDue, locale)}
                    </div>
                  </div>
                  <RentScheduleStatusBadge
                    status={liveSchedule.status}
                    isOverdueRemainder={liveSchedule.isOverdueRemainder}
                  />
                </div>
              </div>
            </div>

            {/* Active Allocations Section */}
            {allocationsQuery.isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : allocationsQuery.isError ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 py-8 text-center">
                <p className="text-xs text-destructive">
                  {tCommon('errorLoading')}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void allocationsQuery.refetch()}
                >
                  {tCommon('retry')}
                </Button>
              </div>
            ) : activeAllocations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 py-10 text-center">
                <Wallet className="h-7 w-7 text-muted-foreground/60" />
                <p className="text-sm font-medium text-foreground">
                  {tSched('paymentRollback.emptyTitle')}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {tSched('paymentRollback.emptyDescription')}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {tSched('paymentRollback.allocationsTitle')}
                    </span>
                    {activeAllocations.length > 1 ? (
                      <span className="text-[11px] text-muted-foreground">
                        {tSched('paymentRollback.selectMultipleHint')}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    {activeAllocations.map((alloc) => {
                      const isSelected = selectedAllocationIds.includes(
                        alloc.allocationId,
                      );
                      const isMulti = activeAllocations.length > 1;
                      const spansMultipleMonths =
                        alloc.otherAffectedSchedules.length > 0;

                      return (
                        <button
                          key={alloc.allocationId}
                          type="button"
                          onClick={() => {
                            if (isMulti) {
                              toggleAllocation(alloc.allocationId);
                            }
                          }}
                          className={cn(
                            'w-full rounded-xl border p-3 text-start transition-all',
                            isMulti ? 'cursor-pointer' : 'cursor-default',
                            isSelected
                              ? 'border-brand/50 bg-brand-subtle/25'
                              : 'border-border/70 bg-background/50 hover:border-border',
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-2.5">
                              {isMulti ? (
                                isSelected ? (
                                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                ) : (
                                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                )
                              ) : (
                                <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              )}
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-semibold text-foreground tabular-nums">
                                    {formatCairoDate(alloc.paymentDate, locale)}
                                  </span>
                                  <Badge
                                    variant="neutral"
                                    className="px-1.5 py-0 text-[10px]"
                                  >
                                    {tLeases(
                                      `paymentMethods.${alloc.paymentMethod}`,
                                    )}
                                  </Badge>
                                  {alloc.referenceNumber ? (
                                    <span className="break-all text-[11px] text-muted-foreground">
                                      #{alloc.referenceNumber}
                                    </span>
                                  ) : null}
                                  {spansMultipleMonths ? (
                                    <Badge
                                      variant="warning"
                                      className="px-1.5 py-0 text-[10px]"
                                    >
                                      {tSched(
                                        'paymentRollback.multiMonthBadge',
                                      )}
                                    </Badge>
                                  ) : null}
                                </div>
                                <div className="text-[11px] text-muted-foreground tabular-nums">
                                  {tSched('paymentRollback.paymentTotal')}:{' '}
                                  <span className="font-medium text-foreground">
                                    {formatEgp(alloc.paymentAmount, locale)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 text-end">
                              <div className="font-display text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatEgp(alloc.allocatedAmount, locale)}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {tSched('paymentRollback.allocatedHere')}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Rollback Mode Selection */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground">
                    {tSched('paymentRollback.modeTitle')}
                  </span>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setMode('REVERSE_PAYMENT')}
                      className={cn(
                        'flex flex-col gap-1.5 rounded-xl border p-3 text-start transition-all',
                        mode === 'REVERSE_PAYMENT'
                          ? 'border-destructive/60 bg-destructive/5 ring-1 ring-destructive/25'
                          : 'border-border/70 bg-background/50 hover:border-border hover:bg-muted/30',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <XCircle className="h-4 w-4 text-destructive" />
                          <span>
                            {tSched('paymentRollback.modes.reverseTitle')}
                          </span>
                        </div>
                        {mode === 'REVERSE_PAYMENT' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-destructive" />
                        ) : null}
                      </div>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {tSched('paymentRollback.modes.reverseDescription')}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('UNALLOCATE_ONLY')}
                      className={cn(
                        'flex flex-col gap-1.5 rounded-xl border p-3 text-start transition-all',
                        mode === 'UNALLOCATE_ONLY'
                          ? 'border-brand/60 bg-brand-subtle/30 ring-1 ring-brand/25'
                          : 'border-border/70 bg-background/50 hover:border-border hover:bg-muted/30',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          <span>
                            {tSched('paymentRollback.modes.unallocateTitle')}
                          </span>
                        </div>
                        {mode === 'UNALLOCATE_ONLY' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
                        ) : null}
                      </div>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {tSched('paymentRollback.modes.unallocateDescription')}
                      </p>
                    </button>
                  </div>
                </div>

                {/* Multi-Month Impact Warning (when REVERSE_PAYMENT affects other schedules) */}
                {mode === 'REVERSE_PAYMENT' &&
                otherAffectedSchedules.length > 0 ? (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div className="space-y-1.5">
                        <p className="font-semibold text-amber-800 dark:text-amber-300">
                          {tSched('paymentRollback.multiMonthWarningTitle')}
                        </p>
                        <p className="leading-relaxed text-amber-800/90 dark:text-amber-200/90">
                          {tSched(
                            'paymentRollback.multiMonthWarningDescription',
                          )}
                        </p>
                        <ul className="space-y-1 pt-0.5">
                          {otherAffectedSchedules.map((other) => (
                            <li
                              key={other.allocationId}
                              className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg bg-background/70 px-2.5 py-1.5 text-[11px] tabular-nums"
                            >
                              <span>
                                {formatCairoDate(other.dueDate, locale)} (
                                {formatDateRange(
                                  other.periodStart,
                                  other.periodEnd,
                                  locale,
                                )}
                                )
                              </span>
                              <span className="font-semibold text-foreground">
                                {formatEgp(other.allocatedAmount, locale)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Rollback Amount Summary & Mandatory Audit Reason */}
                <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {tSched('paymentRollback.amountToRollback')}
                    </span>
                    <span className="font-display font-bold text-foreground tabular-nums">
                      {formatEgp(selectedTotalAmount, locale)}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <Label
                      htmlFor="payment-rollback-reason"
                      className="text-xs font-semibold text-foreground"
                    >
                      {tLeases('reason')}
                    </Label>
                    <Input
                      id="payment-rollback-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={tSched('paymentRollback.reasonPlaceholder')}
                      maxLength={500}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sticky Glass Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-white/40 px-5 py-3 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            {activeAllocations.length > 0 ? (
              <Button
                type="submit"
                variant={
                  mode === 'REVERSE_PAYMENT' ? 'destructive' : 'default'
                }
                disabled={!canSubmit}
                className="gap-2"
              >
                {rollbackMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                <span>
                  {mode === 'REVERSE_PAYMENT'
                    ? tSched('paymentRollback.confirmReverse')
                    : tSched('paymentRollback.confirmUnallocate')}
                </span>
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

