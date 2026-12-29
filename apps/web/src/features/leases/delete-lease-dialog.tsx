'use client';

import * as React from 'react';
import type { LeaseDetailDto, SupportedLocale } from '@eirady/shared';
import { AlertTriangle, Loader2, ShieldAlert, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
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
import { formatDateRange } from '@/lib/utils';
import { useDeleteLease, useLeaseDetail } from './hooks';

export function DeleteLeaseDialog({
  open,
  onOpenChange,
  leaseId,
  initialLease,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaseId: string | null;
  initialLease?: LeaseDetailDto | null;
  onDeleted?: () => void;
}) {
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const tValidation = useTranslations('validation');
  const locale = useLocale() as SupportedLocale;

  const detailQuery = useLeaseDetail(open && leaseId ? leaseId : '');
  const lease =
    detailQuery.data ?? (initialLease?.id === leaseId ? initialLease : null);
  const policy = lease?.policy;
  const deleteMutation = useDeleteLease();

  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (!open) {
      setReason('');
    }
  }, [open]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lease || !policy?.canDelete) return;

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      toast.error(tValidation('auditReasonMin'));
      return;
    }

    try {
      await deleteMutation.mutateAsync({
        leaseId: lease.id,
        reason: trimmedReason,
      });
      toast.success(tLeases('delete.successToast'));
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Glass Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-5 py-3.5 pe-12 text-start backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
              <Trash2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-0.5 text-start">
              <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                {tLeases('delete.title')}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {tLeases('delete.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {detailQuery.isLoading && !lease ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : !lease || !policy ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void detailQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              {/* Lease Summary */}
              <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-foreground">
                      {lease.tenantName} — {lease.unitNumber}
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {lease.propertyName} •{' '}
                      {formatDateRange(lease.startDate, lease.endDate, locale)}
                    </div>
                  </div>
                  <LeaseStatusBadge status={lease.status} />
                </div>
              </div>

              {!policy.canDelete ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div className="space-y-1">
                    <p className="font-semibold text-destructive">
                      {tLeases('delete.blockedTitle')}
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {policy.deleteBlockedReason
                        ? localizeApiError(
                            new Error(policy.deleteBlockedReason),
                            locale,
                          )
                        : tLeases('delete.blockedFallback')}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {policy.scheduleCount > 0 ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <p className="leading-relaxed text-amber-800 dark:text-amber-200">
                        {tLeases('delete.schedulesWarning', {
                          count: policy.scheduleCount,
                        })}
                      </p>
                    </div>
                  ) : null}

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="delete-lease-reason"
                      className="text-xs font-semibold text-foreground"
                    >
                      {tLeases('reason')}
                    </Label>
                    <Input
                      id="delete-lease-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={tLeases('delete.reasonPlaceholder')}
                      maxLength={500}
                    />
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
              {policy.canDelete ? (
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={
                    deleteMutation.isPending || reason.trim().length < 3
                  }
                  className="gap-2"
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  <span>{tLeases('delete.confirmButton')}</span>
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
