'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  PaymentMethod,
  type PaymentAllocationStrategy,
  type SupportedLocale,
} from '@pms/shared';
import { FileText, Loader2, Upload } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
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
import { Textarea } from '@/components/ui/textarea';
import { uploadAttachmentFile } from '@/features/attachments/api';
import { useLeases } from '@/features/leases/hooks';
import { useRentSchedules } from '@/features/rent-schedules/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatEgp } from '@/lib/utils';
import { useCreatePayment } from './hooks';

const PAYMENT_METHOD_VALUES = [
  PaymentMethod.INSTAPAY,
  PaymentMethod.CASH,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

const recordPaymentSchema = z.object({
  leaseId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
  referenceNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(3000).optional(),
  allocationStrategy: z.enum(['FIFO', 'MANUAL']),
});

type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;

export function RecordPaymentDialog({
  open,
  onOpenChange,
  defaultLeaseId,
  defaultAmount,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLeaseId?: string;
  defaultAmount?: number;
  onCreated?: (paymentId: string) => void;
}) {
  const tPay = useTranslations('payments');
  const tLeases = useTranslations('leases');
  const tSched = useTranslations('rentSchedules');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const leasesQuery = useLeases({ limit: 100 });
  const createPaymentMutation = useCreatePayment();

  const [uploading, setUploading] = React.useState(false);
  const [receiptAttachment, setReceiptAttachment] = React.useState<{
    id: string;
    name: string;
  } | null>(null);
  const [manualAmounts, setManualAmounts] = React.useState<
    Record<string, string>
  >({});
  const [idempotencyKey, setIdempotencyKey] = React.useState('');

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      leaseId: defaultLeaseId ?? '',
      amount: defaultAmount ?? 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: '',
      notes: '',
      allocationStrategy: 'FIFO',
    },
  });

  const selectedLeaseId = watch('leaseId');
  const enteredAmount = Number(watch('amount') || 0);
  const strategy = watch('allocationStrategy') as PaymentAllocationStrategy;

  const schedulesQuery = useRentSchedules({
    leaseId: selectedLeaseId || undefined,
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
      const freshKey =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? `pay-${crypto.randomUUID()}`
          : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      setIdempotencyKey(freshKey);
      setReceiptAttachment(null);
      setManualAmounts({});
      reset({
        leaseId: defaultLeaseId ?? leasesQuery.data?.data[0]?.id ?? '',
        amount: defaultAmount ?? 0,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: '',
        notes: '',
        allocationStrategy: 'FIFO',
      });
    }
  }, [open, defaultLeaseId, defaultAmount, leasesQuery.data, reset]);

  React.useEffect(() => {
    setManualAmounts({});
  }, [selectedLeaseId]);

  const manualAllocatedSum = React.useMemo(() => {
    let total = 0;
    for (const val of Object.values(manualAmounts)) {
      const num = Number(val);
      if (Number.isFinite(num) && num > 0) {
        total += num;
      }
    }
    return total;
  }, [manualAmounts]);

  const handleUploadReceipt = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadAttachmentFile(
        AttachmentEntityType.PAYMENT,
        file,
      );
      setReceiptAttachment({ id: uploaded.id, name: uploaded.originalName });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: RecordPaymentFormValues) => {
    const manualAllocations =
      values.allocationStrategy === 'MANUAL'
        ? Object.entries(manualAmounts)
            .map(([rentScheduleId, raw]) => ({
              rentScheduleId,
              amount: Number(raw),
            }))
            .filter((item) => Number.isFinite(item.amount) && item.amount > 0)
        : undefined;

    try {
      const created = await createPaymentMutation.mutateAsync({
        leaseId: values.leaseId,
        amount: values.amount,
        paymentDate: values.paymentDate,
        paymentMethod: values.paymentMethod,
        referenceNumber: values.referenceNumber || undefined,
        notes: values.notes || undefined,
        receiptAttachmentId: receiptAttachment?.id,
        idempotencyKey,
        allocationStrategy: values.allocationStrategy,
        manualAllocations,
      });
      onOpenChange(false);
      onCreated?.(created.id);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const leases = leasesQuery.data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tPay('recordPayment')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pay-lease">{tPay('lease')}</Label>
            <Controller
              control={control}
              name="leaseId"
              render={({ field }) => (
                <Select
                  dir={dir}
                  disabled={Boolean(defaultLeaseId)}
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="pay-lease">
                    <SelectValue placeholder={tPay('selectLease')} />
                  </SelectTrigger>
                  <SelectContent>
                    {leases.map((lease) => (
                      <SelectItem key={lease.id} value={lease.id}>
                        {lease.tenantName} — {lease.unitNumber} (
                        {lease.propertyName})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.leaseId ? (
              <p className="text-xs text-destructive">
                {errors.leaseId.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">{tPay('amount')}</Label>
              <Input
                id="pay-amount"
                type="number"
                step="0.01"
                dir="ltr"
                {...register('amount')}
              />
              {errors.amount ? (
                <p className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-date">{tPay('paymentDate')}</Label>
              <Input
                id="pay-date"
                type="date"
                dir="ltr"
                {...register('paymentDate')}
              />
              {errors.paymentDate ? (
                <p className="text-xs text-destructive">
                  {errors.paymentDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-method">{tPay('paymentMethod')}</Label>
              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="pay-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHOD_VALUES.map((pm) => (
                        <SelectItem key={pm} value={pm}>
                          {tLeases(`paymentMethods.${pm}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pay-ref">
                {tPay('referenceNumber')} ({tCommon('optional')})
              </Label>
              <Input id="pay-ref" dir="ltr" {...register('referenceNumber')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-receipt">{tPay('receiptFile')}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="pay-receipt"
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(e) => void handleUploadReceipt(e)}
                />
                {uploading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
              </div>
              {receiptAttachment ? (
                <p className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{receiptAttachment.name}</span>
                </p>
              ) : null}
            </div>
          </div>

          {/* Allocation Strategy Selector */}
          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="pay-strategy">{tPay('allocationMode')}</Label>
              <Controller
                control={control}
                name="allocationStrategy"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="pay-strategy">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FIFO">{tPay('modeFifo')}</SelectItem>
                      <SelectItem value="MANUAL">
                        {tPay('modeManual')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">
                {strategy === 'FIFO' ? tPay('fifoHint') : tPay('manualHint')}
              </p>
            </div>

            {selectedLeaseId ? (
              unpaidSchedules.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {tPay('noUnpaidSchedules')}
                </p>
              ) : strategy === 'MANUAL' ? (
                <div className="space-y-2">
                  <div className="max-h-48 space-y-2 overflow-y-auto pe-1">
                    {unpaidSchedules.map((sched) => {
                      const val = manualAmounts[sched.id] ?? '';
                      return (
                        <div
                          key={sched.id}
                          className="flex flex-col gap-2 rounded-md border border-border bg-card p-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold tabular-nums">
                                {formatCairoDate(sched.dueDate, locale)}
                              </span>
                              <RentScheduleStatusBadge
                                status={sched.status}
                                isOverdueRemainder={sched.isOverdueRemainder}
                              />
                            </div>
                            <div className="text-muted-foreground tabular-nums">
                              {tSched('outstandingAmount')}:{' '}
                              {formatEgp(sched.outstandingAmount, locale)}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              max={sched.outstandingAmount}
                              dir="ltr"
                              value={val}
                              onChange={(e) =>
                                setManualAmounts((prev) => ({
                                  ...prev,
                                  [sched.id]: e.target.value,
                                }))
                              }
                              placeholder="0.00"
                              className="h-8 w-28 text-xs tabular-nums"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 px-2 text-xs"
                              onClick={() =>
                                setManualAmounts((prev) => ({
                                  ...prev,
                                  [sched.id]: sched.outstandingAmount,
                                }))
                              }
                            >
                              {tPay('fillRemaining')}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs tabular-nums">
                    <span>
                      {tPay('allocatedAmount')}:{' '}
                      <strong
                        className={
                          manualAllocatedSum > enteredAmount
                            ? 'text-destructive'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {formatEgp(manualAllocatedSum, locale)}
                      </strong>
                    </span>
                    <span>
                      {tPay('unallocatedCredit')}:{' '}
                      <strong>
                        {formatEgp(
                          Math.max(0, enteredAmount - manualAllocatedSum),
                          locale,
                        )}
                      </strong>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1 text-xs text-muted-foreground">
                  {unpaidSchedules.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between tabular-nums"
                    >
                      <span>{formatCairoDate(s.dueDate, locale)}</span>
                      <span>
                        {tSched('outstandingAmount')}:{' '}
                        {formatEgp(s.outstandingAmount, locale)}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-notes">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="pay-notes" {...register('notes')} />
          </div>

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
              disabled={createPaymentMutation.isPending || uploading}
            >
              {createPaymentMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tCommon('save')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
