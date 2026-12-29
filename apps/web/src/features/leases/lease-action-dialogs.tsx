'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DepositTransactionType,
  PaymentMethod,
  type LeaseDetailDto,
  type SupportedLocale,
} from '@eirady/shared';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { localizeApiError } from '@/lib/api/error-messages';
import { formatDateRange, formatEgp } from '@/lib/utils';
import {
  auditReasonSchema,
  isoDateSchema,
  moneyAmountSchema,
} from '@/lib/validations/schemas';
import {
  useAmendLeaseRent,
  useRecordDeposit,
  useTerminateLease,
} from './hooks';

// =========================================================================
// 1. Rent Amendment Dialog
// =========================================================================
const amendRentSchema = z.object({
  effectiveFromPeriodStart: isoDateSchema,
  newRent: moneyAmountSchema(),
  reason: auditReasonSchema(1000),
});

type AmendRentValues = z.infer<typeof amendRentSchema>;

export function AmendRentDialog({
  open,
  onOpenChange,
  lease,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lease: LeaseDetailDto;
}) {
  const tLeases = useTranslations('leases');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const amendMutation = useAmendLeaseRent();

  const eligibleSchedules = React.useMemo(
    () =>
      lease.rentSchedules.filter(
        (s) => !s.isVoided && Number(s.allocatedAmount) === 0,
      ),
    [lease.rentSchedules],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AmendRentValues>({
    resolver: zodResolver(amendRentSchema),
    defaultValues: {
      effectiveFromPeriodStart: eligibleSchedules[0]?.periodStart ?? '',
      newRent: Number(lease.monthlyRent),
      reason: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        effectiveFromPeriodStart: eligibleSchedules[0]?.periodStart ?? '',
        newRent: Number(lease.monthlyRent),
        reason: '',
      });
    }
  }, [open, eligibleSchedules, lease.monthlyRent, reset]);

  const onSubmit = async (values: AmendRentValues) => {
    try {
      await amendMutation.mutateAsync({
        leaseId: lease.id,
        ...values,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tLeases('amendTitle')}</DialogTitle>
          <DialogDescription>{tLeases('amendDescription')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="amend-period">{tLeases('effectivePeriod')}</Label>
            <Controller
              control={control}
              name="effectiveFromPeriodStart"
              render={({ field }) => (
                <Select
                  items={Object.fromEntries(
                    eligibleSchedules.map((s) => [
                      s.periodStart,
                      `${formatDateRange(s.periodStart, s.periodEnd, locale)} (${formatEgp(s.amountDue, locale)})`,
                    ]),
                  )}
                  value={field.value || null}
                  onValueChange={(v) => field.onChange(v ?? '')}
                >
                  <SelectTrigger id="amend-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleSchedules.map((s) => (
                      <SelectItem key={s.id} value={s.periodStart}>
                        <span className="tabular-nums">
                          {formatDateRange(s.periodStart, s.periodEnd, locale)}{' '}
                          ({formatEgp(s.amountDue, locale)})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="amend-rent">{tLeases('newMonthlyRent')}</Label>
            <InputGroup>
              <InputGroupInput
                id="amend-rent"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                placeholder="0.00"
                aria-invalid={Boolean(errors.newRent)}
                className="font-semibold tabular-nums rtl:text-right"
                {...register('newRent')}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>{tApp('currencyCode')}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            {errors.newRent ? (
              <p className="text-xs text-destructive">
                {errors.newRent.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="amend-reason">{tLeases('reason')}</Label>
            <Textarea id="amend-reason" {...register('reason')} />
            {errors.reason ? (
              <p className="text-xs text-destructive">
                {errors.reason.message}
              </p>
            ) : null}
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
              disabled={
                amendMutation.isPending || eligibleSchedules.length === 0
              }
            >
              {amendMutation.isPending ? (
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

// =========================================================================
// 2. Early Terminate Lease Dialog
// =========================================================================
const terminateSchema = z.object({
  terminatedAt: isoDateSchema,
  reason: auditReasonSchema(1000),
});

type TerminateValues = z.infer<typeof terminateSchema>;

export function TerminateLeaseDialog({
  open,
  onOpenChange,
  lease,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lease: LeaseDetailDto;
}) {
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const terminateMutation = useTerminateLease();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TerminateValues>({
    resolver: zodResolver(terminateSchema),
    defaultValues: {
      terminatedAt: new Date().toISOString().slice(0, 10),
      reason: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        terminatedAt: new Date().toISOString().slice(0, 10),
        reason: '',
      });
    }
  }, [open, reset]);

  const onSubmit = async (values: TerminateValues) => {
    try {
      await terminateMutation.mutateAsync({
        leaseId: lease.id,
        ...values,
      });
      onOpenChange(false);
      toast.success(tLeases('terminateSuccessToast'), {
        action: {
          label: tLeases('terminateInspectCta'),
          onClick: () =>
            router.push(`/leases/${lease.id}?tab=inspections`),
        },
      });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tLeases('terminateTitle')}</DialogTitle>
          <DialogDescription>
            {tLeases('terminateDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="term-date">{tLeases('terminatedAt')}</Label>
            <Controller
              control={control}
              name="terminatedAt"
              render={({ field }) => (
                <DatePicker
                  id="term-date"
                  value={field.value}
                  onChange={field.onChange}
                  min={lease.startDate}
                  max={lease.endDate}
                  aria-invalid={Boolean(errors.terminatedAt)}
                />
              )}
            />
            {errors.terminatedAt ? (
              <p className="text-xs text-destructive">
                {errors.terminatedAt.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="term-reason">{tLeases('reason')}</Label>
            <Textarea id="term-reason" {...register('reason')} />
            {errors.reason ? (
              <p className="text-xs text-destructive">
                {errors.reason.message}
              </p>
            ) : null}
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
              variant="destructive"
              disabled={terminateMutation.isPending}
            >
              {terminateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tLeases('terminateLease')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// =========================================================================
// 3. Record Security Deposit Transaction Dialog
// =========================================================================
const DEPOSIT_TYPES = [
  DepositTransactionType.COLLECTION,
  DepositTransactionType.DEDUCTION,
  DepositTransactionType.REFUND,
] as const;

const PAYMENT_METHODS = [
  PaymentMethod.CASH,
  PaymentMethod.INSTAPAY,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

const depositSchema = z.object({
  type: z.enum(DEPOSIT_TYPES),
  amount: moneyAmountSchema(),
  transactionDate: isoDateSchema,
  paymentMethod: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().trim().max(120).optional(),
  reason: z.string().trim().max(1000).optional(),
});

type DepositFormValues = z.infer<typeof depositSchema>;

export function RecordDepositDialog({
  open,
  onOpenChange,
  leaseId,
  defaultType = DepositTransactionType.COLLECTION,
  defaultAmount = 0,
  defaultReason = '',
  sourceInspectionId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaseId: string;
  defaultType?: DepositTransactionType;
  defaultAmount?: number;
  defaultReason?: string;
  sourceInspectionId?: string;
}) {
  const tLeases = useTranslations('leases');
  const tExp = useTranslations('expenses');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const recordMutation = useRecordDeposit();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DepositFormValues>({
    resolver: zodResolver(depositSchema),
    defaultValues: {
      type: defaultType,
      amount: defaultAmount,
      transactionDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.INSTAPAY,
      referenceNumber: '',
      reason: defaultReason,
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        type: defaultType,
        amount: defaultAmount,
        transactionDate: new Date().toISOString().slice(0, 10),
        paymentMethod: PaymentMethod.INSTAPAY,
        referenceNumber: '',
        reason: defaultReason,
      });
    }
  }, [open, reset, defaultType, defaultAmount, defaultReason]);

  const onSubmit = async (values: DepositFormValues) => {
    try {
      await recordMutation.mutateAsync({
        leaseId,
        payload: {
          ...values,
          referenceNumber: values.referenceNumber || undefined,
          reason: values.reason || undefined,
          ...(sourceInspectionId &&
          values.type === DepositTransactionType.DEDUCTION
            ? { sourceInspectionId }
            : {}),
        },
      });
      toast.success(tLeases('depositRecordedToast'));
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tLeases('recordDeposit')}</DialogTitle>
          {sourceInspectionId ? (
            <DialogDescription>
              {tLeases('depositLinkedInspectionHint')}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dep-type">{tLeases('depositType')}</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select
                    items={Object.fromEntries(
                      DEPOSIT_TYPES.map((dt) => [
                        dt,
                        tLeases(`depositTypes.${dt}`),
                      ]),
                    )}
                    value={field.value}
                    onValueChange={(v) => {
                      if (v) field.onChange(v);
                    }}
                  >
                    <SelectTrigger id="dep-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEPOSIT_TYPES.map((dt) => (
                        <SelectItem key={dt} value={dt}>
                          {tLeases(`depositTypes.${dt}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dep-amount">{tExp('amount')}</Label>
              <InputGroup>
                <InputGroupInput
                  id="dep-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  placeholder="0.00"
                  aria-invalid={Boolean(errors.amount)}
                  className="font-semibold tabular-nums rtl:text-right"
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
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dep-date">{tLeases('transactionDate')}</Label>
              <Controller
                control={control}
                name="transactionDate"
                render={({ field }) => (
                  <DatePicker
                    id="dep-date"
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={Boolean(errors.transactionDate)}
                  />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dep-method">{tLeases('paymentMethod')}</Label>
              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <Select
                    items={Object.fromEntries(
                      PAYMENT_METHODS.map((pm) => [
                        pm,
                        tLeases(`paymentMethods.${pm}`),
                      ]),
                    )}
                    value={field.value}
                    onValueChange={(v) => {
                      if (v) field.onChange(v);
                    }}
                  >
                    <SelectTrigger id="dep-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((pm) => (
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

          <div className="space-y-1.5">
            <Label htmlFor="dep-ref">
              {tLeases('referenceNumber')} ({tCommon('optional')})
            </Label>
            <Input id="dep-ref" dir="ltr" {...register('referenceNumber')} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-reason">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="dep-reason" {...register('reason')} />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={recordMutation.isPending}>
              {recordMutation.isPending ? (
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
