'use client';

import * as React from 'react';
import type {
  PaymentAllocationStrategy,
  PaymentDto,
  SupportedLocale,
} from '@eirady/shared';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRentSchedules } from '@/features/rent-schedules/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatEgp } from '@/lib/utils';
import { useAllocatePaymentCredit } from './hooks';

export function AllocateCreditDialog({
  open,
  onOpenChange,
  payment,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: PaymentDto | null;
}) {
  const tPay = useTranslations('payments');
  const tSched = useTranslations('rentSchedules');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const [strategy, setStrategy] =
    React.useState<PaymentAllocationStrategy>('FIFO');
  const [manualAmounts, setManualAmounts] = React.useState<
    Record<string, string>
  >({});

  const allocateMutation = useAllocatePaymentCredit();
  const schedulesQuery = useRentSchedules({
    leaseId: payment?.leaseId,
    limit: 200,
  });

  const unpaidSchedules = React.useMemo(
    () =>
      (schedulesQuery.data?.data ?? []).filter(
        (s) => !s.isVoided && Number(s.outstandingAmount) > 0,
      ),
    [schedulesQuery.data?.data],
  );

  React.useEffect(() => {
    if (open) {
      setStrategy('FIFO');
      setManualAmounts({});
    }
  }, [open]);

  if (!payment) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const manualAllocations =
      strategy === 'MANUAL'
        ? Object.entries(manualAmounts)
            .map(([rentScheduleId, raw]) => ({
              rentScheduleId,
              amount: Number(raw),
            }))
            .filter((item) => Number.isFinite(item.amount) && item.amount > 0)
        : undefined;

    try {
      await allocateMutation.mutateAsync({
        paymentId: payment.id,
        allocationStrategy: strategy,
        manualAllocations,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{tPay('allocateCreditTitle')}</DialogTitle>
          <DialogDescription>
            {tPay('allocateCreditDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {tPay('availableCredit')}
            </span>
            <span className="font-display text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatEgp(payment.unallocatedAmount, locale)}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label>{tPay('allocationMode')}</Label>
            <Select
              items={{
                FIFO: tPay('modeFifo'),
                MANUAL: tPay('modeManual'),
              }}
              value={strategy}
              onValueChange={(v) => {
                if (v) setStrategy(v as PaymentAllocationStrategy);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="FIFO">{tPay('modeFifo')}</SelectItem>
                <SelectItem value="MANUAL">{tPay('modeManual')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {strategy === 'MANUAL' ? (
            <div className="dialog-scrollbar max-h-56 space-y-2 overflow-y-auto pe-1">
              {unpaidSchedules.map((sched) => (
                <div
                  key={sched.id}
                  className="flex flex-col gap-2 rounded-md border border-border bg-card p-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold tabular-nums">
                        {formatCairoDate(sched.dueDate, locale)}
                      </span>
                      <RentScheduleStatusBadge
                        status={sched.status}
                        isOverdueRemainder={sched.isOverdueRemainder}
                      />
                    </div>
                    <div className="mt-0.5 text-muted-foreground tabular-nums">
                      {tSched('outstandingAmount')}:{' '}
                      {formatEgp(sched.outstandingAmount, locale)}
                    </div>
                  </div>

                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max={sched.outstandingAmount}
                    dir="ltr"
                    value={manualAmounts[sched.id] ?? ''}
                    onChange={(e) =>
                      setManualAmounts((prev) => ({
                        ...prev,
                        [sched.id]: e.target.value,
                      }))
                    }
                    placeholder="0.00"
                    className="h-8 w-full text-xs tabular-nums sm:w-28"
                  />
                </div>
              ))}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={
                allocateMutation.isPending || unpaidSchedules.length === 0
              }
            >
              {allocateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tPay('allocateCredit')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
