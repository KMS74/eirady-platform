'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  PaymentMethod,
  type PaymentAllocationStrategy,
  type PaymentDetailDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertCircle,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Copy,
  Landmark,
  Layers,
  Loader2,
  MessageCircle,
  Paperclip,
  Plus,
  Printer,
  RotateCcw,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { RentScheduleStatusBadge } from '@/components/leases/status-badges';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  FileAttachmentField,
  type UploadedAttachmentValue,
} from '@/components/ui/file-attachment-field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useLeases } from '@/features/leases/hooks';
import { useRentSchedules } from '@/features/rent-schedules/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';
import {
  isoDateSchema,
  moneyAmountSchema,
  requiredUuidSchema,
} from '@/lib/validations/schemas';
import { useCreatePayment, useCreateReceiptShareLink } from './hooks';
import {
  buildPublicReceiptUrl,
  buildWhatsAppReceiptHref,
  buildWhatsAppReceiptSummary,
  getPaymentReceiptShortNo,
} from './whatsapp-receipt';

const PAYMENT_METHOD_VALUES = [
  PaymentMethod.INSTAPAY,
  PaymentMethod.CASH,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

const PAYMENT_METHOD_ICONS: Record<
  (typeof PAYMENT_METHOD_VALUES)[number],
  React.ComponentType<{ className?: string }>
> = {
  [PaymentMethod.INSTAPAY]: Smartphone,
  [PaymentMethod.CASH]: Banknote,
  [PaymentMethod.BANK_TRANSFER]: Landmark,
  [PaymentMethod.OTHER]: CircleDollarSign,
};

const recordPaymentSchema = z.object({
  leaseId: requiredUuidSchema('selectLease'),
  amount: moneyAmountSchema(),
  paymentDate: isoDateSchema,
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
  referenceNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(3000).optional(),
  allocationStrategy: z.enum(['FIFO', 'MANUAL']),
});

type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;

function toPiastres(value: number | string): number {
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

function fromPiastres(piastres: number): number {
  return piastres / 100;
}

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
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const leasesQuery = useLeases({ limit: 100 });
  const createPaymentMutation = useCreatePayment();
  const createShareMutation = useCreateReceiptShareLink();

  const [uploading, setUploading] = React.useState(false);
  const [receiptAttachment, setReceiptAttachment] =
    React.useState<UploadedAttachmentValue | null>(null);
  const [manualAmounts, setManualAmounts] = React.useState<
    Record<string, string>
  >({});
  const [idempotencyKey, setIdempotencyKey] = React.useState('');
  const [createdPayment, setCreatedPayment] =
    React.useState<PaymentDetailDto | null>(null);
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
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
  const enteredPiastres = toPiastres(enteredAmount);
  const strategy = watch('allocationStrategy') as PaymentAllocationStrategy;

  const schedulesQuery = useRentSchedules({
    leaseId: selectedLeaseId || undefined,
    limit: 200,
  });

  const unpaidSchedules = React.useMemo(
    () =>
      (schedulesQuery.data?.data ?? [])
        .filter((s) => !s.isVoided && Number(s.outstandingAmount) > 0)
        .sort((a, b) => {
          const byDue = a.dueDate.localeCompare(b.dueDate);
          if (byDue !== 0) return byDue;
          return a.periodStart.localeCompare(b.periodStart);
        }),
    [schedulesQuery.data?.data],
  );

  const totalUnpaidPiastres = React.useMemo(
    () =>
      unpaidSchedules.reduce(
        (sum, sched) => sum + toPiastres(sched.outstandingAmount),
        0,
      ),
    [unpaidSchedules],
  );

  const nextSchedule = unpaidSchedules[0] ?? null;

  // Real-time FIFO allocation preview using integer piastres
  const fifoPreview = React.useMemo(() => {
    let remaining = enteredPiastres;
    const rows = unpaidSchedules.map((sched) => {
      const duePiastres = toPiastres(sched.outstandingAmount);
      const applied = Math.min(remaining, duePiastres);
      remaining -= applied;
      return {
        schedule: sched,
        appliedPiastres: applied,
        duePiastres,
        isFull: applied > 0 && applied >= duePiastres,
        isPartial: applied > 0 && applied < duePiastres,
      };
    });
    return {
      rows,
      creditPiastres: remaining,
    };
  }, [enteredPiastres, unpaidSchedules]);

  const wasOpenRef = React.useRef(false);

  const resetFormForNewPayment = React.useCallback(() => {
    const freshKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `pay-${crypto.randomUUID()}`
        : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    setIdempotencyKey(freshKey);
    setReceiptAttachment(null);
    setManualAmounts({});
    setCreatedPayment(null);
    setCopiedSummary(false);
    reset({
      leaseId: defaultLeaseId ?? leasesQuery.data?.data[0]?.id ?? '',
      amount: defaultAmount ?? 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: '',
      notes: '',
      allocationStrategy: 'FIFO',
    });
  }, [defaultLeaseId, defaultAmount, leasesQuery.data, reset]);

  React.useEffect(() => {
    if (open && !wasOpenRef.current) {
      resetFormForNewPayment();
    } else if (!open && wasOpenRef.current) {
      setCreatedPayment(null);
    }
    wasOpenRef.current = open;
  }, [open, resetFormForNewPayment]);

  // Populate default lease once leases finish loading on initial dialog open
  React.useEffect(() => {
    if (
      open &&
      !createdPayment &&
      !selectedLeaseId &&
      leasesQuery.data?.data[0]?.id
    ) {
      setValue('leaseId', defaultLeaseId ?? leasesQuery.data.data[0].id);
    }
  }, [
    open,
    createdPayment,
    selectedLeaseId,
    defaultLeaseId,
    leasesQuery.data,
    setValue,
  ]);

  React.useEffect(() => {
    setManualAmounts({});
  }, [selectedLeaseId]);

  const manualAllocatedPiastres = React.useMemo(() => {
    let total = 0;
    for (const val of Object.values(manualAmounts)) {
      total += toPiastres(val);
    }
    return total;
  }, [manualAmounts]);

  const isManualOverAllocated =
    strategy === 'MANUAL' && manualAllocatedPiastres > enteredPiastres;

  const hasAnyManualEntry = Object.values(manualAmounts).some(
    (v) => toPiastres(v) > 0,
  );

  const onSubmit = async (values: RecordPaymentFormValues) => {
    if (strategy === 'MANUAL' && manualAllocatedPiastres > enteredPiastres) {
      toast.error(tPay('form.overAllocatedWarning'));
      return;
    }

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
      setCreatedPayment(created);
      onCreated?.(created.id);
      // Pre-generate the public receipt share link in the background so 1-click WhatsApp
      // sharing includes the PDF link with zero popup-blocker delay.
      void createShareMutation
        .mutateAsync({ paymentId: created.id, expiresInDays: 90 })
        .then((withShare) => {
          setCreatedPayment((prev) =>
            prev && prev.id === withShare.id ? withShare : prev,
          );
        })
        .catch(() => {
          // Fallback: WhatsApp text still works even if link pre-generation fails
        });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const leases = leasesQuery.data?.data ?? [];
  const selectedLease = leases.find((l) => l.id === selectedLeaseId);

  if (createdPayment) {
    const shareUrl = buildPublicReceiptUrl(createdPayment.receiptShareToken);
    const whatsAppHref = buildWhatsAppReceiptHref(
      createdPayment,
      locale,
      shareUrl,
    );
    const activeAllocCount = createdPayment.allocations.filter(
      (a) => !a.isReversed,
    ).length;
    const unallocatedNum = Number(createdPayment.unallocatedAmount);
    const receiptShortNo = getPaymentReceiptShortNo(createdPayment.id);

    const handleCopySuccessSummary = async () => {
      try {
        await navigator.clipboard.writeText(
          buildWhatsAppReceiptSummary(createdPayment, locale, shareUrl),
        );
        setCopiedSummary(true);
        toast.success(tPay('copiedWhatsApp'));
        window.setTimeout(() => setCopiedSummary(false), 2000);
      } catch {
        toast.error(tPay('share.copyFailed'));
      }
    };

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <DialogTitle className="text-lg font-semibold">
                  {tPay('recordedSuccess.title')}
                </DialogTitle>
                <DialogDescription className="text-xs sm:text-sm">
                  {tPay('recordedSuccess.subtitle', {
                    receiptNo: receiptShortNo,
                  })}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border/70 bg-muted/35 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {tPay('receipt.amountReceived')}
                </span>
                <span className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatEgp(createdPayment.amount, locale)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3 text-xs">
                <div>
                  <span className="block text-[11px] text-muted-foreground">
                    {tLeases('tenant')}
                  </span>
                  <span className="font-semibold text-foreground">
                    {createdPayment.tenantName}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-muted-foreground">
                    {tPay('propertyUnit')}
                  </span>
                  <span className="font-medium text-foreground">
                    {createdPayment.propertyName} — {createdPayment.unitNumber}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-muted-foreground">
                    {tPay('allocatedAmount')}
                  </span>
                  <span className="font-medium text-foreground tabular-nums">
                    {activeAllocCount > 0
                      ? tPay('recordedSuccess.monthsCovered', {
                          count: activeAllocCount,
                        })
                      : tPay('recordedSuccess.savedAsCreditOnly')}
                  </span>
                </div>
                {unallocatedNum > 0 ? (
                  <div>
                    <span className="block text-[11px] text-muted-foreground">
                      {tPay('unallocatedCredit')}
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatEgp(createdPayment.unallocatedAmount, locale)}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
              >
                {createShareMutation.isPending && !shareUrl ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MessageCircle className="h-4 w-4" />
                )}
                <span>{tPay('recordedSuccess.shareWhatsAppCta')}</span>
              </a>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1.5 rounded-xl"
                  onClick={() => void handleCopySuccessSummary()}
                >
                  {copiedSummary ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedSummary
                      ? tPay('receipt.copied')
                      : tPay('copyWhatsApp')}
                  </span>
                </Button>

                <Button
                  render={
                    <Link
                      href={`/payments/${createdPayment.id}/receipt`}
                      onClick={() => onOpenChange(false)}
                    />
                  }
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1.5 rounded-xl"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{tPay('recordedSuccess.viewReceiptCta')}</span>
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={resetFormForNewPayment}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{tPay('recordedSuccess.recordAnother')}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                {tPay('recordedSuccess.done')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-4 py-4 pe-11 backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-5 sm:pe-12">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand-subtle text-brand">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {tPay('recordPayment')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {tPay('form.subtitle')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable Form Body */}
          <div className="dialog-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            {/* Section 1: Lease & Balance Context */}
            <section className="space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Building2 className="h-4 w-4 text-brand" />
                <h3>{tPay('form.sectionLease')}</h3>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-lease">{tPay('lease')}</Label>
                <Controller
                  control={control}
                  name="leaseId"
                  render={({ field }) => (
                    <Select
                      items={Object.fromEntries(
                        leases.map((lease) => [
                          lease.id,
                          `${lease.tenantName} — ${lease.unitNumber} (${lease.propertyName})`,
                        ]),
                      )}
                      disabled={Boolean(defaultLeaseId)}
                      value={field.value || null}
                      onValueChange={(v) => field.onChange(v ?? '')}
                    >
                      <SelectTrigger id="pay-lease">
                        <SelectValue placeholder={tPay('selectLease')} />
                      </SelectTrigger>
                      <SelectContent>
                        {leases.map((lease) => (
                          <SelectItem key={lease.id} value={lease.id}>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="font-medium">
                                {lease.tenantName}
                              </span>
                              <span className="text-muted-foreground">
                                — {lease.unitNumber} ({lease.propertyName})
                              </span>
                            </span>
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

              {/* Live Lease Balance Strip */}
              {selectedLease ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/35 px-4 py-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {selectedLease.tenantName}
                    </p>
                    <p className="text-muted-foreground">
                      {selectedLease.propertyName} — {selectedLease.unitNumber}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-end">
                      <p className="text-[11px] text-muted-foreground">
                        {tPay('form.totalOutstanding')}
                      </p>
                      <p
                        className={cn(
                          'text-sm font-semibold tabular-nums',
                          totalUnpaidPiastres > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400',
                        )}
                      >
                        {formatEgp(fromPiastres(totalUnpaidPiastres), locale)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'rounded-md px-2 py-1 text-[11px] font-medium tabular-nums',
                        unpaidSchedules.length > 0
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
                      )}
                    >
                      {unpaidSchedules.length > 0
                        ? tPay('form.unpaidCount', {
                            count: unpaidSchedules.length,
                          })
                        : tPay('form.allSettled')}
                    </span>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Section 2: Payment Details */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Banknote className="h-4 w-4 text-brand" />
                <h3>{tPay('form.sectionDetails')}</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pay-amount">{tPay('amount')}</Label>
                  <InputGroup className="h-11">
                    <InputGroupInput
                      id="pay-amount"
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.amount)}
                      className="text-base font-semibold tabular-nums rtl:text-right"
                      {...register('amount')}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.amount ? (
                    <p className="text-xs text-destructive">
                      {errors.amount.message}
                    </p>
                  ) : null}

                  {/* Quick-Fill Amount Chips */}
                  {unpaidSchedules.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {nextSchedule ? (
                        <button
                          type="button"
                          onClick={() =>
                            setValue(
                              'amount',
                              Number(nextSchedule.outstandingAmount),
                              {
                                shouldValidate: true,
                                shouldDirty: true,
                              },
                            )
                          }
                          className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-brand tabular-nums"
                        >
                          {tPay('form.quickFillNext', {
                            amount: formatEgp(
                              nextSchedule.outstandingAmount,
                              locale,
                            ),
                          })}
                        </button>
                      ) : null}
                      {unpaidSchedules.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setValue(
                              'amount',
                              fromPiastres(totalUnpaidPiastres),
                              {
                                shouldValidate: true,
                                shouldDirty: true,
                              },
                            )
                          }
                          className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-brand tabular-nums"
                        >
                          {tPay('form.quickFillAll', {
                            amount: formatEgp(
                              fromPiastres(totalUnpaidPiastres),
                              locale,
                            ),
                          })}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pay-date">{tPay('paymentDate')}</Label>
                  <Controller
                    control={control}
                    name="paymentDate"
                    render={({ field }) => (
                      <DatePicker
                        id="pay-date"
                        value={field.value}
                        onChange={field.onChange}
                        className="h-11"
                        aria-invalid={Boolean(errors.paymentDate)}
                      />
                    )}
                  />
                  {errors.paymentDate ? (
                    <p className="text-xs text-destructive">
                      {errors.paymentDate.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Payment Method Interactive Cards */}
              <div className="space-y-2">
                <Label>{tPay('paymentMethod')}</Label>
                <Controller
                  control={control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tPay('paymentMethod')}
                      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                    >
                      {PAYMENT_METHOD_VALUES.map((pm) => {
                        const Icon = PAYMENT_METHOD_ICONS[pm];
                        const isSelected = field.value === pm;
                        return (
                          <button
                            key={pm}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => field.onChange(pm)}
                            className={cn(
                              'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-center text-xs font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                              isSelected
                                ? 'border-brand bg-brand-subtle/40 text-foreground shadow-xs'
                                : 'border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground',
                            )}
                          >
                            <Icon
                              className={cn(
                                'h-4 w-4',
                                isSelected
                                  ? 'text-brand'
                                  : 'text-muted-foreground',
                              )}
                            />
                            <span className="leading-tight">
                              {tLeases(`paymentMethods.${pm}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-ref">
                  {tPay('referenceNumber')}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({tCommon('optional')})
                  </span>
                </Label>
                <Input
                  id="pay-ref"
                  dir="ltr"
                  placeholder={tPay('form.referencePlaceholder')}
                  className="tabular-nums"
                  {...register('referenceNumber')}
                />
              </div>
            </section>

            {/* Section 3: Allocation Strategy & Live Preview */}
            <section className="space-y-3.5 border-t border-border/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Layers className="h-4 w-4 text-brand" />
                  <h3>{tPay('form.sectionAllocation')}</h3>
                </div>

                {/* Segmented FIFO / Manual Toggle */}
                <Controller
                  control={control}
                  name="allocationStrategy"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tPay('allocationMode')}
                      className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={field.value === 'FIFO'}
                        onClick={() => field.onChange('FIFO')}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                          field.value === 'FIFO'
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-brand" />
                        <span>{tPay('form.modeFifoShort')}</span>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={field.value === 'MANUAL'}
                        onClick={() => field.onChange('MANUAL')}
                        className={cn(
                          'rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                          field.value === 'MANUAL'
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {tPay('form.modeManualShort')}
                      </button>
                    </div>
                  )}
                />
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {strategy === 'FIFO' ? tPay('fifoHint') : tPay('manualHint')}
                </p>

                {selectedLeaseId ? (
                  unpaidSchedules.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{tPay('noUnpaidSchedules')}</span>
                    </div>
                  ) : strategy === 'MANUAL' ? (
                    <div className="space-y-3">
                      <div className="dialog-scrollbar max-h-56 space-y-2 overflow-y-auto pe-1">
                        {unpaidSchedules.map((sched) => {
                          const val = manualAmounts[sched.id] ?? '';
                          const schedDuePiastres = toPiastres(
                            sched.outstandingAmount,
                          );
                          const currentRowPiastres = toPiastres(val);
                          const otherAllocated =
                            manualAllocatedPiastres - currentRowPiastres;
                          const remainingBudget = Math.max(
                            0,
                            enteredPiastres - otherAllocated,
                          );
                          const smartFillPiastres =
                            enteredPiastres > 0
                              ? Math.min(schedDuePiastres, remainingBudget)
                              : schedDuePiastres;

                          return (
                            <div
                              key={sched.id}
                              className={cn(
                                'flex flex-col gap-2 rounded-lg border bg-card p-3 transition-colors sm:flex-row sm:items-center sm:justify-between',
                                currentRowPiastres > 0
                                  ? 'border-brand/45'
                                  : 'border-border',
                              )}
                            >
                              <div className="space-y-1 text-xs">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-foreground tabular-nums">
                                    {formatCairoDate(sched.dueDate, locale)}
                                  </span>
                                  <RentScheduleStatusBadge
                                    status={sched.status}
                                    isOverdueRemainder={sched.isOverdueRemainder}
                                  />
                                </div>
                                <div className="text-muted-foreground tabular-nums">
                                  {tSched('outstandingAmount')}:{' '}
                                  <span className="font-medium text-foreground">
                                    {formatEgp(sched.outstandingAmount, locale)}
                                  </span>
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
                                  className="h-8 flex-1 text-xs font-medium tabular-nums sm:w-28 sm:flex-none"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-2.5 text-xs"
                                  onClick={() =>
                                    setManualAmounts((prev) => ({
                                      ...prev,
                                      [sched.id]:
                                        smartFillPiastres > 0
                                          ? fromPiastres(
                                              smartFillPiastres,
                                            ).toFixed(2)
                                          : sched.outstandingAmount,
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

                      {/* Manual Summary Bar */}
                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                          <div className="flex flex-wrap items-center gap-4">
                            <span>
                              {tPay('allocatedAmount')}:{' '}
                              <strong
                                className={cn(
                                  'font-semibold',
                                  isManualOverAllocated
                                    ? 'text-destructive'
                                    : 'text-emerald-700 dark:text-emerald-400',
                                )}
                              >
                                {formatEgp(
                                  fromPiastres(manualAllocatedPiastres),
                                  locale,
                                )}
                              </strong>
                            </span>
                            <span>
                              {tPay('form.remainingToAllocate')}:{' '}
                              <strong className="font-semibold text-foreground">
                                {formatEgp(
                                  fromPiastres(
                                    Math.max(
                                      0,
                                      enteredPiastres - manualAllocatedPiastres,
                                    ),
                                  ),
                                  locale,
                                )}
                              </strong>
                            </span>
                          </div>

                          {hasAnyManualEntry ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                              onClick={() => setManualAmounts({})}
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>{tPay('form.clearAllocations')}</span>
                            </Button>
                          ) : null}
                        </div>

                        {isManualOverAllocated ? (
                          <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{tPay('form.overAllocatedWarning')}</span>
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    /* Live FIFO Settlement Preview */
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {tPay('form.fifoPreviewTitle')}
                      </p>
                      <div className="space-y-1.5">
                        {fifoPreview.rows.slice(0, 5).map((row) => (
                          <div
                            key={row.schedule.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground tabular-nums">
                                {formatCairoDate(row.schedule.dueDate, locale)}
                              </span>
                              <RentScheduleStatusBadge
                                status={row.schedule.status}
                                isOverdueRemainder={
                                  row.schedule.isOverdueRemainder
                                }
                              />
                            </div>

                            <div className="flex items-center gap-2.5 tabular-nums">
                              <span className="text-muted-foreground">
                                {formatEgp(
                                  row.schedule.outstandingAmount,
                                  locale,
                                )}
                              </span>
                              {row.isFull ? (
                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  {tPay('form.willSettleFull')}
                                </span>
                              ) : row.isPartial ? (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                  {tPay('form.willSettlePartial', {
                                    amount: formatEgp(
                                      fromPiastres(row.appliedPiastres),
                                      locale,
                                    ),
                                  })}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>

                      {enteredPiastres > 0 && fifoPreview.creditPiastres > 0 ? (
                        <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-300">
                          <span>{tPay('form.remainingAsCredit')}</span>
                          <strong className="font-semibold tabular-nums">
                            {formatEgp(
                              fromPiastres(fifoPreview.creditPiastres),
                              locale,
                            )}
                          </strong>
                        </div>
                      ) : null}
                    </div>
                  )
                ) : null}
              </div>
            </section>

            {/* Section 4: Transfer Receipt & Notes */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Paperclip className="h-4 w-4 text-brand" />
                <h3>{tPay('form.sectionReceipt')}</h3>
              </div>

              <FileAttachmentField
                id="pay-receipt"
                entityType={AttachmentEntityType.PAYMENT}
                label={tPay('form.receiptUploadLabel')}
                description={tPay('form.receiptUploadHint')}
                optionalLabel={tCommon('optional')}
                value={receiptAttachment}
                onChange={setReceiptAttachment}
                onUploadingChange={setUploading}
                disabled={createPaymentMutation.isPending}
              />

              <div className="space-y-1.5">
                <Label htmlFor="pay-notes">
                  {tCommon('notes')}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({tCommon('optional')})
                  </span>
                </Label>
                <Textarea
                  id="pay-notes"
                  rows={2}
                  className="resize-none"
                  {...register('notes')}
                />
              </div>
            </section>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border/70 bg-white/40 px-4 py-3.5 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div className="text-xs text-muted-foreground empty:hidden sm:block">
              {enteredPiastres > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-subtle px-2.5 py-1 font-semibold text-brand tabular-nums">
                  <Banknote className="h-3.5 w-3.5" />
                  <span>{formatEgp(enteredAmount, locale)}</span>
                </span>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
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
                  createPaymentMutation.isPending ||
                  uploading ||
                  isManualOverAllocated
                }
                className="gap-2"
              >
                {createPaymentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{tPay('form.confirmCta')}</span>
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
