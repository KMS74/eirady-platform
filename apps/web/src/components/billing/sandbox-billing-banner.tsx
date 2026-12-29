'use client';

import * as React from 'react';
import {
  type BillingMode,
  isTrialExtensionEligible,
} from '@eirady/shared';
import {
  Check,
  Clock,
  Copy,
  FlaskConical,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { TrialExtensionDialog } from '@/components/billing/trial-extension-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useEntitlements,
  useLatestTrialExtensionRequest,
} from '@/features/billing/hooks';
import { PAYMOB_SANDBOX_TEST_CARD } from '@/lib/billing/sandbox';
import { cn } from '@/lib/utils';

export interface SandboxTestCardBoxProps {
  compact?: boolean;
  className?: string;
}

export function SandboxTestCardBox({
  compact = false,
  className,
}: SandboxTestCardBoxProps) {
  const tBill = useTranslations('billing');
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PAYMOB_SANDBOX_TEST_CARD.number);
      setCopied(true);
      toast.success(tBill('sandbox.copiedCard'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(PAYMOB_SANDBOX_TEST_CARD.number);
    }
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-amber-500/35 bg-background/85 text-xs',
        compact ? 'p-3' : 'p-3.5',
        className,
      )}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-foreground">
          {tBill('sandbox.testCardTitle')}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 px-2.5 text-[11px]"
          onClick={() => void handleCopy()}
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-600" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          <span>{tBill('sandbox.copyCard')}</span>
        </Button>
      </div>

      <div
        dir="ltr"
        className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4"
      >
        <div className="col-span-2 rounded-lg bg-muted/60 px-2.5 py-1.5 sm:col-span-2">
          <p className="text-[10px] text-muted-foreground">
            {tBill('sandbox.cardNumber')}
          </p>
          <p className="font-mono font-bold tracking-wider text-foreground">
            {PAYMOB_SANDBOX_TEST_CARD.formattedNumber}
          </p>
        </div>

        <div className="rounded-lg bg-muted/60 px-2.5 py-1.5">
          <p className="text-[10px] text-muted-foreground">
            {tBill('sandbox.expiry')} / {tBill('sandbox.cvv')}
          </p>
          <p className="font-mono font-bold text-foreground">
            {PAYMOB_SANDBOX_TEST_CARD.expiryMonth}/
            {PAYMOB_SANDBOX_TEST_CARD.expiryYear} ·{' '}
            {PAYMOB_SANDBOX_TEST_CARD.cvv}
          </p>
        </div>

        <div className="rounded-lg bg-muted/60 px-2.5 py-1.5">
          <p className="text-[10px] text-muted-foreground">
            {tBill('sandbox.cardHolder')}
          </p>
          <p className="truncate font-mono font-semibold text-foreground">
            {PAYMOB_SANDBOX_TEST_CARD.holder}
          </p>
        </div>
      </div>
    </div>
  );
}

export interface SandboxBillingBannerProps {
  billingMode?: BillingMode;
  checkoutEnabled?: boolean;
  showTestCard?: boolean;
  compact?: boolean;
  className?: string;
}

export function SandboxBillingBanner({
  billingMode,
  checkoutEnabled = true,
  showTestCard = true,
  compact = false,
  className,
}: SandboxBillingBannerProps) {
  const tBill = useTranslations('billing');
  const [extensionDialogOpen, setExtensionDialogOpen] = React.useState(false);
  const { data: ent } = useEntitlements(billingMode === 'sandbox');
  const { data: latestRequest } = useLatestTrialExtensionRequest(
    billingMode === 'sandbox',
  );

  if (billingMode !== 'sandbox') {
    return null;
  }

  const hasPendingRequest = latestRequest?.status === 'PENDING';
  const canRequestExtension =
    hasPendingRequest ||
    (ent !== undefined && isTrialExtensionEligible(ent));

  return (
    <>
      <div
        role="status"
        className={cn(
          'rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100',
          compact ? 'space-y-2.5 p-3.5 text-xs' : 'space-y-3 p-4 text-xs sm:p-5',
          className,
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
              {checkoutEnabled ? (
                <FlaskConical className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning" className="text-[10px] font-bold">
                  {tBill('sandbox.badge')}
                </Badge>
                <p className="font-display text-xs font-bold sm:text-sm">
                  {tBill('sandbox.title')}
                </p>
              </div>
              <p className="leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                {checkoutEnabled
                  ? showTestCard
                    ? tBill('sandbox.descEnabled')
                    : tBill('sandbox.descEnabledNoCard')
                  : tBill('sandbox.descPaused')}
              </p>
            </div>
          </div>

          {canRequestExtension ? (
            <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setExtensionDialogOpen(true)}
                className="h-8 shrink-0 gap-1.5 border-amber-600/40 bg-background/80 text-xs hover:bg-background"
              >
                {hasPendingRequest ? (
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <Send className="h-3.5 w-3.5 text-brand" />
                )}
                <span>
                  {hasPendingRequest
                    ? tBill('trialExtension.pendingBadgeCta')
                    : tBill('sandbox.requestPilotCta')}
                </span>
              </Button>
              <p className="max-w-xs text-[11px] leading-snug text-amber-900/80 dark:text-amber-200/80 sm:text-end">
                {tBill('sandbox.requestPilotNote')}
              </p>
            </div>
          ) : null}
        </div>

        {checkoutEnabled && showTestCard ? (
          <SandboxTestCardBox compact={compact} />
        ) : null}
      </div>

      <TrialExtensionDialog
        open={extensionDialogOpen}
        onOpenChange={setExtensionDialogOpen}
      />
    </>
  );
}
