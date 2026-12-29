'use client';

import * as React from 'react';
import {
  CostBearer,
  PaymentMethod,
  mapMaintenanceCategoryToExpenseCategory,
  type CostBearer as CostBearerValue,
  type MaintenanceRequestDetailDto,
  type PaymentMethod as PaymentMethodValue,
  type SupportedLocale,
} from '@eirady/shared';
import { CheckCircle2, Loader2, Receipt, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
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
import { formatEgp } from '@/lib/utils';
import { useResolveMaintenance } from './hooks';
import { MAINTENANCE_COST_BEARERS } from './maintenance-badges';

const PAYMENT_METHODS: readonly PaymentMethodValue[] = [
  PaymentMethod.CASH,
  PaymentMethod.INSTAPAY,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
];

export function ResolveMaintenanceDialog({
  open,
  onOpenChange,
  ticket,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: MaintenanceRequestDetailDto;
}) {
  const t = useTranslations('maintenance');
  const tLeases = useTranslations('leases');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const resolveMutation = useResolveMaintenance();

  const heldDeposit = ticket.leaseHeldDepositBalance
    ? Number(ticket.leaseHeldDepositBalance)
    : 0;
  const canDeductDeposit = Boolean(ticket.leaseId) && heldDeposit > 0;

  const [costBearer, setCostBearer] = React.useState<CostBearerValue>(
    ticket.costBearer === CostBearer.UNDECIDED
      ? CostBearer.OWNER
      : ticket.costBearer,
  );
  const [actualCost, setActualCost] = React.useState(
    ticket.estimatedCost ?? '',
  );
  const [resolvedAt, setResolvedAt] = React.useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [vendor, setVendor] = React.useState(ticket.vendor ?? '');
  const [resolutionNotes, setResolutionNotes] = React.useState('');

  const [recordExpense, setRecordExpense] = React.useState(true);
  const [expenseAmount, setExpenseAmount] = React.useState(
    ticket.estimatedCost ?? '',
  );
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethodValue>(
    PaymentMethod.CASH,
  );

  const [deductDeposit, setDeductDeposit] = React.useState(false);
  const [deductAmount, setDeductAmount] = React.useState('');

  React.useEffect(() => {
    if (!open) return;
    const initialBearer =
      ticket.costBearer === CostBearer.UNDECIDED
        ? CostBearer.OWNER
        : ticket.costBearer;
    const initialCost = ticket.estimatedCost ?? '';
    setCostBearer(initialBearer);
    setActualCost(initialCost);
    setResolvedAt(new Date().toISOString().slice(0, 10));
    setVendor(ticket.vendor ?? '');
    setResolutionNotes('');
    setPaymentMethod(PaymentMethod.CASH);

    if (initialBearer === CostBearer.OWNER) {
      setRecordExpense(Number(initialCost) > 0);
      setExpenseAmount(initialCost);
      setDeductDeposit(false);
      setDeductAmount('');
    } else if (initialBearer === CostBearer.TENANT) {
      setRecordExpense(false);
      setExpenseAmount('');
      setDeductDeposit(canDeductDeposit && Number(initialCost) > 0);
      setDeductAmount(
        canDeductDeposit && Number(initialCost) > 0
          ? Math.min(Number(initialCost), heldDeposit).toFixed(2)
          : '',
      );
    } else if (initialBearer === CostBearer.SHARED) {
      const half = Number(initialCost) > 0 ? (Number(initialCost) / 2).toFixed(2) : '';
      setRecordExpense(Boolean(half));
      setExpenseAmount(half);
      setDeductDeposit(canDeductDeposit && Boolean(half));
      setDeductAmount(
        canDeductDeposit && half
          ? Math.min(Number(half), heldDeposit).toFixed(2)
          : '',
      );
    } else {
      setRecordExpense(false);
      setExpenseAmount('');
      setDeductDeposit(false);
      setDeductAmount('');
    }
  }, [open, ticket, canDeductDeposit, heldDeposit]);

  const handleBearerChange = (next: CostBearerValue) => {
    setCostBearer(next);
    const total = Number(actualCost) || 0;
    if (next === CostBearer.OWNER) {
      setDeductDeposit(false);
      setDeductAmount('');
      if (total > 0) {
        setRecordExpense(true);
        setExpenseAmount(total.toFixed(2));
      }
    } else if (next === CostBearer.TENANT) {
      setRecordExpense(false);
      setExpenseAmount('');
      if (canDeductDeposit && total > 0) {
        setDeductDeposit(true);
        setDeductAmount(Math.min(total, heldDeposit).toFixed(2));
      }
    } else if (next === CostBearer.SHARED) {
      if (total > 0) {
        const half = (total / 2).toFixed(2);
        setRecordExpense(true);
        setExpenseAmount(half);
        if (canDeductDeposit) {
          setDeductDeposit(true);
          setDeductAmount(Math.min(Number(half), heldDeposit).toFixed(2));
        }
      }
    } else {
      setRecordExpense(false);
      setDeductDeposit(false);
    }
  };

  const costBearerItems = React.useMemo(
    () =>
      Object.fromEntries(
        MAINTENANCE_COST_BEARERS.map((cb) => [cb, t(`costBearers.${cb}`)]),
      ),
    [t],
  );

  const paymentMethodItems = React.useMemo(
    () =>
      Object.fromEntries(
        PAYMENT_METHODS.map((pm) => [pm, tLeases(`paymentMethods.${pm}`)]),
      ),
    [tLeases],
  );

  const showExpenseToggle =
    costBearer === CostBearer.OWNER || costBearer === CostBearer.SHARED;
  const showDeductToggle =
    canDeductDeposit &&
    (costBearer === CostBearer.TENANT || costBearer === CostBearer.SHARED);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedActual = actualCost.trim() ? Number(actualCost.trim()) : null;
    const parsedExp = expenseAmount.trim()
      ? Number(expenseAmount.trim())
      : null;
    const parsedDed = deductAmount.trim() ? Number(deductAmount.trim()) : null;

    try {
      await resolveMutation.mutateAsync({
        id: ticket.id,
        payload: {
          costBearer,
          actualCost:
            parsedActual !== null && Number.isFinite(parsedActual)
              ? parsedActual
              : null,
          resolvedAt: resolvedAt || undefined,
          vendor: vendor.trim() || null,
          resolutionNotes: resolutionNotes.trim() || null,
          ...(showExpenseToggle &&
          recordExpense &&
          parsedExp !== null &&
          parsedExp > 0
            ? {
                createExpense: {
                  amount: parsedExp,
                  paymentMethod,
                  category: mapMaintenanceCategoryToExpenseCategory(
                    ticket.category,
                  ),
                },
              }
            : {}),
          ...(showDeductToggle &&
          deductDeposit &&
          parsedDed !== null &&
          parsedDed > 0
            ? {
                deductFromDeposit: {
                  amount: parsedDed,
                  reason: `${t('deductionReasonPrefix')}: ${ticket.title}`,
                },
              }
            : {}),
        },
      });
      toast.success(t('resolvedToast'));
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t('resolveDialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>{t('resolveDialogDesc')}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-0.5 py-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('costBearerLabel')}</Label>
              <Select
                items={costBearerItems}
                value={costBearer}
                onValueChange={(val) => {
                  if (val) handleBearerChange(val as CostBearerValue);
                }}
              >
                <SelectTrigger id="resolve-cost-bearer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_COST_BEARERS.map((cb) => (
                    <SelectItem key={cb} value={cb}>
                      {t(`costBearers.${cb}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resolve-actual-cost">{t('actualCostLabel')}</Label>
              <InputGroup>
                <InputGroupInput
                  id="resolve-actual-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  value={actualCost}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setActualCost(nextVal);
                    if (costBearer === CostBearer.OWNER && recordExpense) {
                      setExpenseAmount(nextVal);
                    } else if (
                      costBearer === CostBearer.TENANT &&
                      deductDeposit
                    ) {
                      setDeductAmount(nextVal);
                    }
                  }}
                  placeholder="0.00"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('resolvedAtLabel')}</Label>
              <DatePicker value={resolvedAt} onChange={setResolvedAt} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resolve-vendor">{t('vendorLabel')}</Label>
              <Input
                id="resolve-vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder={t('vendorPlaceholder')}
                maxLength={160}
              />
            </div>
          </div>

          {/* Financial Settlement Toggles */}
          {showExpenseToggle ? (
            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/25 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  id="resolve-record-expense"
                  type="checkbox"
                  checked={recordExpense}
                  onChange={(e) => setRecordExpense(e.target.checked)}
                  className="size-4 rounded border-input accent-brand"
                />
                <Receipt className="size-3.5 text-brand" />
                <span>{t('recordAsExpenseToggle')}</span>
              </label>

              {recordExpense ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="resolve-expense-amount" className="text-xs">
                      {t('ownerExpenseAmountLabel')}
                    </Label>
                    <InputGroup className="h-9">
                      <InputGroupInput
                        id="resolve-expense-amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        dir="ltr"
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        className="h-9 text-xs tabular-nums rtl:text-right"
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupText className="text-xs">
                          {tApp('currencyCode')}
                        </InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('paymentMethodLabel')}</Label>
                    <Select
                      items={paymentMethodItems}
                      value={paymentMethod}
                      onValueChange={(val) => {
                        if (val) setPaymentMethod(val as PaymentMethodValue);
                      }}
                    >
                      <SelectTrigger className="h-9 text-xs">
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
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {showDeductToggle ? (
            <div className="space-y-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  id="resolve-deduct-deposit"
                  type="checkbox"
                  checked={deductDeposit}
                  onChange={(e) => setDeductDeposit(e.target.checked)}
                  className="size-4 rounded border-input accent-brand"
                />
                <ShieldAlert className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span>{t('deductFromDepositToggle')}</span>
              </label>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t('heldDepositAvailable', {
                  amount: formatEgp(heldDeposit.toFixed(2), locale),
                })}
              </p>

              {deductDeposit ? (
                <div className="space-y-1">
                  <Label htmlFor="resolve-deduct-amount" className="text-xs">
                    {t('tenantDeductionAmountLabel')}
                  </Label>
                  <InputGroup className="h-9">
                    <InputGroupInput
                      id="resolve-deduct-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={heldDeposit}
                      dir="ltr"
                      value={deductAmount}
                      onChange={(e) => setDeductAmount(e.target.value)}
                      className="h-9 text-xs tabular-nums rtl:text-right"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText className="text-xs">
                        {tApp('currencyCode')}
                      </InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="resolve-notes">{t('resolutionNotesLabel')}</Label>
            <Textarea
              id="resolve-notes"
              rows={2}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder={t('resolutionNotesPlaceholder')}
              maxLength={3000}
            />
          </div>

          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={resolveMutation.isPending}>
              {resolveMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              <span>{t('resolveSubmitCta')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
