'use client';

import * as React from 'react';
import type {
  BillingInterval,
  BillingInvoiceDto,
  PlanCode,
  SupportedLocale,
} from '@eirady/shared';
import { Clock, CreditCard, Loader2, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getRemainingMinutes } from '@/lib/billing/pending-checkout';
import { formatEgp } from '@/lib/utils';

export interface PendingCheckoutConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingInvoice: BillingInvoiceDto | null;
  requestedPlan: Exclude<PlanCode, 'FREE'> | null;
  requestedInterval: BillingInterval | null;
  onContinuePending: (invoice: BillingInvoiceDto) => void;
  onReplaceAndSwitch: () => void | Promise<void>;
  loading?: boolean;
}

export function PendingCheckoutConflictDialog({
  open,
  onOpenChange,
  pendingInvoice,
  requestedPlan,
  requestedInterval,
  onContinuePending,
  onReplaceAndSwitch,
  loading = false,
}: PendingCheckoutConflictDialogProps) {
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');

  if (!pendingInvoice || !requestedPlan || !requestedInterval) {
    return null;
  }

  const remainingMinutes = getRemainingMinutes(pendingInvoice.expiresAt);
  const expiryText =
    remainingMinutes === null || remainingMinutes <= 1
      ? tBill('pendingCheckout.expiresSoon')
      : tBill('pendingCheckout.expiresInMinutes', {
          minutes: remainingMinutes,
        });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="space-y-2">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <Clock className="h-3.5 w-3.5" />
            <span>{tBill('pendingCheckout.badge')}</span>
          </div>
          <DialogTitle className="font-display text-lg font-bold">
            {tBill('pendingCheckout.conflictTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed sm:text-sm">
            {tBill('pendingCheckout.conflictDesc', {
              currentPlan: tBill(`plans.${pendingInvoice.plan}`),
              currentInterval: tBill(`intervals.${pendingInvoice.interval}`),
              amount: formatEgp(pendingInvoice.amount, locale),
              expiryText,
              nextPlan: tBill(`plans.${requestedPlan}`),
              nextInterval: tBill(`intervals.${requestedInterval}`),
            })}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            className="w-full gap-1.5 sm:w-auto"
            onClick={() => void onReplaceAndSwitch()}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{tBill('pendingCheckout.conflictReplace')}</span>
          </Button>

          {pendingInvoice.checkoutUrl ? (
            <Button
              type="button"
              size="sm"
              disabled={loading}
              className="w-full gap-1.5 sm:w-auto"
              onClick={() => {
                onOpenChange(false);
                onContinuePending(pendingInvoice);
              }}
            >
              <CreditCard className="h-3.5 w-3.5 shrink-0" />
              <span>{tBill('pendingCheckout.conflictContinue')}</span>
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
