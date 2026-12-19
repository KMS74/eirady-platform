'use client';

import * as React from 'react';
import {
  BillingInterval,
  PLAN_RANK,
  PLANS,
  PlanCode,
  type SupportedLocale,
} from '@pms/shared';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SandboxBillingBanner } from '@/components/billing/sandbox-billing-banner';
import { SandboxCheckoutConfirmDialog } from '@/components/billing/sandbox-checkout-confirm-dialog';
import { useEntitlements, useStartCheckout } from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  subscribeUpgradeRequired,
  type UpgradePromptPayload,
} from '@/lib/billing/upgrade-events';
import { cn } from '@/lib/utils';

const PAID_TIERS = [PlanCode.STARTER, PlanCode.PRO, PlanCode.BUSINESS] as const;
type PaidTier = (typeof PAID_TIERS)[number];

function formatWholeEgp(amount: number, locale: SupportedLocale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: 0,
  }).format(amount);
}

export function UpgradeDialog() {
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');
  const startCheckout = useStartCheckout();

  const [open, setOpen] = React.useState(false);
  const [sandboxConfirmOpen, setSandboxConfirmOpen] = React.useState(false);
  const [prompt, setPrompt] = React.useState<UpgradePromptPayload | null>(null);
  const [interval, setInterval] = React.useState<BillingInterval>(
    BillingInterval.MONTHLY,
  );
  const [selectedPlan, setSelectedPlan] = React.useState<PaidTier>(
    PlanCode.PRO,
  );
  const { data: ent } = useEntitlements(open);

  React.useEffect(() => {
    return subscribeUpgradeRequired((payload) => {
      setPrompt(payload);
      const reqPlan = payload.entitlement?.requiredPlan;
      if (
        reqPlan &&
        reqPlan !== PlanCode.FREE &&
        PAID_TIERS.includes(reqPlan as PaidTier)
      ) {
        setSelectedPlan(reqPlan as PaidTier);
      } else {
        setSelectedPlan(PlanCode.PRO);
      }
      setOpen(true);
    });
  }, []);

  const meta = prompt?.entitlement;
  const currentPlanCode = meta?.currentPlan ?? PlanCode.FREE;
  const currentPlanLabel = tBill(`plans.${currentPlanCode}`);
  const minRequiredRank = meta?.requiredPlan
    ? PLAN_RANK[meta.requiredPlan]
    : PLAN_RANK.STARTER;

  const reasonMessage = React.useMemo(() => {
    if (meta?.resource === 'units') {
      return tBill('upgradeDialog.limitUnits', {
        current: meta.current ?? 0,
        limit: meta.limit ?? 3,
        plan: currentPlanLabel,
      });
    }
    if (meta?.resource === 'properties') {
      return tBill('upgradeDialog.limitProperties', {
        current: meta.current ?? 0,
        limit: meta.limit ?? 1,
        plan: currentPlanLabel,
      });
    }
    if (meta?.resource === 'storageMb') {
      return tBill('upgradeDialog.limitStorage', {
        limit: meta.limit ?? 200,
        plan: currentPlanLabel,
      });
    }
    if (meta?.feature === 'reportsExport') {
      return tBill('upgradeDialog.featureReportsExport');
    }
    if (meta?.feature === 'reportsAll') {
      return tBill('upgradeDialog.featureReportsAll');
    }
    if (meta?.feature === 'receiptBranding') {
      return tBill('upgradeDialog.featureReceiptBranding');
    }
    return tBill('upgradeDialog.featureGeneric', { plan: currentPlanLabel });
  }, [meta, currentPlanLabel, tBill]);

  const secondaryTip = React.useMemo(() => {
    if (meta?.resource === 'storageMb') {
      return tBill('upgradeDialog.limitStorageTip');
    }
    if (
      (meta?.resource === 'properties' || meta?.resource === 'units') &&
      meta.limit !== null &&
      meta.limit !== undefined &&
      meta.current !== undefined &&
      meta.current > meta.limit
    ) {
      return tBill('upgradeDialog.overLimitDownsizeHint');
    }
    return null;
  }, [meta, tBill]);

  const isSandbox = ent?.billingMode === 'sandbox';
  const isCheckoutPaused = isSandbox && ent?.checkoutEnabled === false;

  const executeCheckout = async () => {
    try {
      const session = await startCheckout.mutateAsync({
        plan: selectedPlan,
        interval,
      });
      setSandboxConfirmOpen(false);
      setOpen(false);
      window.location.assign(session.checkoutUrl);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleCheckout = async () => {
    if (isCheckoutPaused) {
      return;
    }
    if (isSandbox) {
      setSandboxConfirmOpen(true);
      return;
    }
    await executeCheckout();
  };

  const isAnnual = interval === BillingInterval.ANNUAL;

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="space-y-2">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{tBill('actions.upgradeOrRenew')}</span>
          </div>
          <DialogTitle className="font-display text-xl font-bold">
            {tBill('upgradeDialog.title')}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {reasonMessage}
          </DialogDescription>
          {secondaryTip ? (
            <p className="rounded-lg border border-border/80 bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              {secondaryTip}
            </p>
          ) : null}
        </DialogHeader>

        <div className="space-y-4 pt-1 sm:space-y-5">
          {isSandbox ? (
            <SandboxBillingBanner
              compact
              showTestCard={false}
              billingMode={ent?.billingMode}
              checkoutEnabled={ent?.checkoutEnabled}
            />
          ) : null}

          {/* Monthly / Annual Toggle */}
          <div className="grid w-full grid-cols-2 items-center rounded-xl border border-border/80 bg-muted/60 p-1 sm:inline-flex sm:w-auto">
            <button
              type="button"
              aria-pressed={!isAnnual}
              onClick={() => setInterval(BillingInterval.MONTHLY)}
              className={cn(
                'min-h-10 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-8 sm:px-3.5',
                !isAnnual
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tBill('actions.monthly')}
            </button>
            <button
              type="button"
              aria-pressed={isAnnual}
              onClick={() => setInterval(BillingInterval.ANNUAL)}
              className={cn(
                'inline-flex min-h-10 flex-wrap items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors sm:min-h-8 sm:gap-1.5 sm:px-3',
                isAnnual
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span>{tBill('actions.annual')}</span>
              <span className="whitespace-nowrap rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {tBill('actions.saveTwoMonths')}
              </span>
            </button>
          </div>

          {/* Selectable Paid Tiers */}
          <div className="grid gap-3 sm:grid-cols-3">
            {PAID_TIERS.map((code) => {
              const def = PLANS[code];
              const disabled = PLAN_RANK[code] < minRequiredRank;
              const isSelected = selectedPlan === code;
              const price = isAnnual
                ? def.priceEgp.ANNUAL
                : def.priceEgp.MONTHLY;

              return (
                <button
                  key={code}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedPlan(code)}
                  className={cn(
                    'flex min-w-0 flex-col justify-between rounded-xl border p-3.5 text-start transition-colors sm:p-4',
                    disabled && 'cursor-not-allowed opacity-45',
                    isSelected
                      ? 'border-brand bg-brand-subtle/40 ring-1 ring-brand'
                      : 'border-border bg-card hover:border-foreground/30',
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-display text-sm font-bold text-foreground">
                        {tBill(`plans.${code}`)}
                      </span>
                      {code === PlanCode.PRO ? (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-brand-foreground">
                          {tBill('upgradeDialog.recommendedBadge')}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-1">
                      <span className="font-display text-xl font-bold text-foreground tabular-nums">
                        {formatWholeEgp(price, locale)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {isAnnual
                          ? tBill('actions.perYear')
                          : tBill('actions.perMonth')}
                      </span>
                    </div>

                    <ul className="space-y-1.5 pt-1 text-xs text-muted-foreground">
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {tBill('upgradeDialog.upToUnits', {
                            count: def.limits.units ?? 200,
                          })}
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {def.limits.properties === null
                            ? tBill('upgradeDialog.unlimitedProps')
                            : tBill('upgradeDialog.upToProps', {
                                count: def.limits.properties,
                              })}
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>{tBill('upgradeDialog.exportsIncluded')}</span>
                      </li>
                    </ul>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
            <Link
              href="/settings?tab=billing"
              onClick={() => setOpen(false)}
              className="py-2 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {tBill('upgradeDialog.manageInSettings')}
            </Link>

            <Button
              type="button"
              onClick={() => void handleCheckout()}
              disabled={startCheckout.isPending || isCheckoutPaused}
              className="h-auto min-h-10 w-full whitespace-normal py-2 sm:w-auto"
            >
              {startCheckout.isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : null}
              <span>
                {isCheckoutPaused
                  ? tBill('sandbox.checkoutPausedCta')
                  : tBill('upgradeDialog.continueCheckout')}
              </span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <SandboxCheckoutConfirmDialog
      open={sandboxConfirmOpen}
      onOpenChange={setSandboxConfirmOpen}
      loading={startCheckout.isPending}
      onConfirm={executeCheckout}
    />
    </>
  );
}
