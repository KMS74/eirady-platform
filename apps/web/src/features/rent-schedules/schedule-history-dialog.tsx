'use client';

import * as React from 'react';
import type {
  AuditAction,
  RentScheduleDto,
  RentScheduleHistoryEntryDto,
  RentScheduleSnapshotDto,
  SupportedLocale,
} from '@eirady/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  History,
  Loader2,
  Pencil,
  RotateCcw,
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
import { useRentScheduleHistory, useRollbackRentSchedule } from './hooks';

function formatAuditTimestamp(iso: string, locale: SupportedLocale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

interface SnapshotDiffItem {
  key: string;
  label: string;
  before: string;
  after: string;
}

function buildSnapshotDiffs(
  before: RentScheduleSnapshotDto | null,
  after: RentScheduleSnapshotDto | null,
  locale: SupportedLocale,
  labels: {
    dueDate: string;
    amountDue: string;
    status: string;
    notes: string;
    activeState: string;
    voidedState: string;
    emptyValue: string;
  },
): SnapshotDiffItem[] {
  const items: SnapshotDiffItem[] = [];
  if (!before && !after) return items;

  if (
    before?.dueDate &&
    after?.dueDate &&
    before.dueDate !== after.dueDate
  ) {
    items.push({
      key: 'dueDate',
      label: labels.dueDate,
      before: formatCairoDate(before.dueDate, locale),
      after: formatCairoDate(after.dueDate, locale),
    });
  }

  if (
    before?.amountDue &&
    after?.amountDue &&
    before.amountDue !== after.amountDue
  ) {
    items.push({
      key: 'amountDue',
      label: labels.amountDue,
      before: formatEgp(before.amountDue, locale),
      after: formatEgp(after.amountDue, locale),
    });
  }

  if (
    typeof before?.isVoided === 'boolean' &&
    typeof after?.isVoided === 'boolean' &&
    before.isVoided !== after.isVoided
  ) {
    items.push({
      key: 'isVoided',
      label: labels.status,
      before: before.isVoided ? labels.voidedState : labels.activeState,
      after: after.isVoided ? labels.voidedState : labels.activeState,
    });
  }

  if (
    before?.notes !== undefined &&
    after?.notes !== undefined &&
    before.notes !== after.notes
  ) {
    items.push({
      key: 'notes',
      label: labels.notes,
      before: before.notes || labels.emptyValue,
      after: after.notes || labels.emptyValue,
    });
  }

  return items;
}

export function ScheduleHistoryDialog({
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
  const ArrowIcon = locale === 'ar' ? ArrowLeft : ArrowRight;

  const historyQuery = useRentScheduleHistory(
    open && schedule ? schedule.id : null,
  );
  const rollbackMutation = useRollbackRentSchedule();

  const [selectedEntryId, setSelectedEntryId] = React.useState<string | null>(
    null,
  );
  const [reason, setReason] = React.useState('');

  const entries = React.useMemo(
    () => historyQuery.data?.entries ?? [],
    [historyQuery.data?.entries],
  );
  const liveSchedule = historyQuery.data?.schedule ?? schedule;

  React.useEffect(() => {
    if (!open) {
      setSelectedEntryId(null);
      setReason('');
      return;
    }

    const firstEligible = entries.find((e) => e.canRollback);
    setSelectedEntryId(firstEligible?.id ?? null);
  }, [open, entries]);

  if (!liveSchedule) {
    return null;
  }

  const selectedEntry: RentScheduleHistoryEntryDto | null =
    entries.find((e) => e.id === selectedEntryId) ?? null;

  const handleRollback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !selectedEntry.canRollback) return;

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      toast.error(tValidation('auditReasonMin'));
      return;
    }

    try {
      await rollbackMutation.mutateAsync({
        id: liveSchedule.id,
        auditLogId: selectedEntry.id,
        reason: trimmedReason,
      });
      toast.success(tSched('history.successToast'));
      setReason('');
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const getActionBadge = (action: AuditAction) => {
    if (action === 'ARCHIVE') {
      return (
        <Badge variant="destructive" className="gap-1 text-[11px]">
          <Ban className="h-3 w-3" />
          <span>{tSched('history.actions.ARCHIVE')}</span>
        </Badge>
      );
    }
    if (action === 'REVERSE') {
      return (
        <Badge variant="positive" className="gap-1 text-[11px]">
          <RotateCcw className="h-3 w-3" />
          <span>{tSched('history.actions.REVERSE')}</span>
        </Badge>
      );
    }
    return (
      <Badge variant="warning" className="gap-1 text-[11px]">
        <Pencil className="h-3 w-3" />
        <span>{tSched('history.actions.UPDATE')}</span>
      </Badge>
    );
  };

  const diffLabels = {
    dueDate: tSched('dueDate'),
    amountDue: tSched('amountDue'),
    status: tSched('status'),
    notes: tCommon('notes'),
    activeState: tSched('history.stateActive'),
    voidedState: tSched('statuses.VOIDED'),
    emptyValue: '—',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Glass Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-5 py-3.5 pe-12 text-start backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand-subtle text-brand">
              <History className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-0.5 text-start">
              <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                {tSched('history.title')}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {tSched('history.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleRollback}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable Body */}
          <div className="dialog-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            {/* Current Schedule Summary Strip */}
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
                  <span className="font-display text-sm font-bold tabular-nums">
                    {formatEgp(liveSchedule.amountDue, locale)}
                  </span>
                  <RentScheduleStatusBadge
                    status={liveSchedule.status}
                    isOverdueRemainder={liveSchedule.isOverdueRemainder}
                  />
                </div>
              </div>
            </div>

            {/* Audit Timeline */}
            {historyQuery.isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : historyQuery.isError ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 py-8 text-center">
                <p className="text-xs text-destructive">
                  {tCommon('errorLoading')}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void historyQuery.refetch()}
                >
                  {tCommon('retry')}
                </Button>
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 py-10 text-center">
                <History className="h-7 w-7 text-muted-foreground/60" />
                <p className="text-sm font-medium text-foreground">
                  {tSched('history.emptyTitle')}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {tSched('history.emptyDescription')}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    {tSched('history.timelineTitle')}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {tSched('history.selectHint')}
                  </span>
                </div>

                {entries.map((entry) => {
                  const isSelected = selectedEntryId === entry.id;
                  const diffs = buildSnapshotDiffs(
                    entry.beforeSnapshot,
                    entry.afterSnapshot,
                    locale,
                    diffLabels,
                  );

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={!entry.canRollback}
                      onClick={() => setSelectedEntryId(entry.id)}
                      className={cn(
                        'w-full rounded-xl border p-3 text-start transition-all',
                        entry.canRollback
                          ? isSelected
                            ? 'border-brand/60 bg-brand-subtle/35 ring-1 ring-brand/30'
                            : 'border-border/70 bg-background/50 hover:border-border hover:bg-muted/30'
                          : 'cursor-not-allowed border-border/50 bg-muted/20 opacity-65',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {getActionBadge(entry.action)}
                          {isSelected ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {tSched('history.selectedForRollback')}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {formatAuditTimestamp(entry.createdAt, locale)}
                          {entry.actorName ? ` • ${entry.actorName}` : ''}
                        </span>
                      </div>

                      {diffs.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {diffs.map((diff) => (
                            <div
                              key={diff.key}
                              className="inline-flex max-w-full flex-wrap items-center gap-1.5 break-words rounded-lg border border-border/60 bg-background/70 px-2 py-1 text-xs"
                            >
                              <span className="text-muted-foreground">
                                {diff.label}:
                              </span>
                              <span className="font-medium text-foreground tabular-nums">
                                {diff.before}
                              </span>
                              <ArrowIcon className="h-3 w-3 text-muted-foreground" />
                              <span className="font-semibold text-brand tabular-nums">
                                {diff.after}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {entry.reason ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {tSched('history.reasonLabel')}:
                          </span>{' '}
                          {entry.reason}
                        </p>
                      ) : null}

                      {!entry.canRollback && entry.rollbackDisabledReason ? (
                        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {localizeApiError(
                              new Error(entry.rollbackDisabledReason),
                              locale,
                            )}
                          </span>
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Mandatory Rollback Audit Reason */}
            {selectedEntry && selectedEntry.canRollback ? (
              <div className="space-y-2 rounded-xl border border-brand/30 bg-brand-subtle/20 p-3.5">
                <Label
                  htmlFor="rollback-reason"
                  className="text-xs font-semibold text-foreground"
                >
                  {tLeases('reason')}
                </Label>
                <Input
                  id="rollback-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={tSched('history.reasonPlaceholder')}
                  maxLength={500}
                />
              </div>
            ) : null}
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
            {selectedEntry && selectedEntry.canRollback ? (
              <Button
                type="submit"
                disabled={
                  rollbackMutation.isPending || reason.trim().length < 3
                }
                className="gap-2"
              >
                {rollbackMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                <span>{tSched('history.confirmRollback')}</span>
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
