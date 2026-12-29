'use client';

import * as React from 'react';
import type { BillingInvoiceDto, SupportedLocale } from '@eirady/shared';
import { Clock, CreditCard, Loader2, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getRemainingMinutes,
  isActivePendingInvoice,
} from '@/lib/billing/pending-checkout';
import { cn, formatEgp } from '@/lib/utils';

export interface PendingCheckoutBannerProps {
  invoice: BillingInvoiceDto | null;
  onContinue: (invoice: BillingInvoiceDto) => void;
  onCancel: (invoice: BillingInvoiceDto) => void;
  onExpired?: () => void;
  continuing?: boolean;
  canceling?: boolean;
  compact?: boolean;
  className?: string;
}

export function PendingCheckoutBanner({
  invoice,
  onContinue,
  onCancel,
  onExpired,
  continuing = false,
  canceling = false,
  compact = false,
  className,
}: PendingCheckoutBannerProps) {
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const expiredFiredRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!invoice) {
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(id);
  }, [invoice?.id, invoice?.expiresAt]);

  const remainingMinutes = invoice
    ? getRemainingMinutes(invoice.expiresAt, nowMs)
    : null;

  React.useEffect(() => {
    if (
      invoice &&
      remainingMinutes === 0 &&
      expiredFiredRef.current !== invoice.id
    ) {
      expiredFiredRef.current = invoice.id;
      onExpired?.();
    }
  }, [invoice, onExpired, remainingMinutes]);

  if (!invoice || !isActivePendingInvoice(invoice, nowMs)) {
    return null;
  }

  const expiryLabel =
    remainingMinutes === null
      ? null
      : remainingMinutes <= 1
        ? tBill('pendingCheckout.expiresSoon')
        : tBill('pendingCheckout.expiresInMinutes', {
            minutes: remainingMinutes,
          });

  const busy = continuing || canceling;

  return (
    <div
      role="status"
      className={cn(
        'rounded-2xl border border-brand/35 bg-brand-subtle/40 text-foreground',
        compact ? 'space-y-3 p-3.5 text-xs' : 'space-y-3.5 p-4 text-xs sm:p-5',
        className,
      )}
    >
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
            <Clock className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning" className="text-[10px] font-bold">
                {tBill('pendingCheckout.badge')}
              </Badge>
              {expiryLabel ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/80 px-2 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                  <Clock className="h-3 w-3 text-brand" />
                  <span>{expiryLabel}</span>
                </span>
              ) : null}
            </div>
            <p className="font-display text-xs font-bold sm:text-sm">
              {tBill('pendingCheckout.title')}
            </p>
            <p className="leading-relaxed text-muted-foreground">
              {tBill('pendingCheckout.summary', {
                number: invoice.number,
                plan: tBill(`plans.${invoice.plan}`),
                interval: tBill(`intervals.${invoice.interval}`),
                amount: formatEgp(invoice.amount, locale),
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
          {invoice.checkoutUrl ? (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              className="h-9 w-full gap-1.5 sm:w-auto"
              onClick={() => onContinue(invoice)}
            >
              {continuing ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : (
                <CreditCard className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{tBill('pendingCheckout.continueCta')}</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            className="h-9 w-full gap-1.5 sm:w-auto"
            onClick={() => onCancel(invoice)}
          >
            {canceling ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <XCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{tBill('pendingCheckout.cancelCta')}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
