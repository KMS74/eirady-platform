'use client';

import * as React from 'react';
import {
  BillingInterval,
  BillingInvoiceStatus,
  type BillingInvoiceDto,
  PLANS,
  PLAN_RANK,
  PlanCode,
  SubscriptionStatus,
  type SupportedLocale,
} from '@eirady/shared';
import {
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { PendingCheckoutBanner } from '@/components/billing/pending-checkout-banner';
import { PendingCheckoutConflictDialog } from '@/components/billing/pending-checkout-conflict-dialog';
import { PortfolioLimitBanner } from '@/components/billing/portfolio-limit-banner';
import { SandboxBillingBanner } from '@/components/billing/sandbox-billing-banner';
import { SandboxCheckoutConfirmDialog } from '@/components/billing/sandbox-checkout-confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useBillingInvoices,
  useCancelPendingInvoice,
  useCancelSubscription,
  useEntitlements,
  useResumeSubscription,
  useSimulateExpiry,
  useStartCheckout,
  useSubscription,
} from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  extractPendingCheckoutConflict,
  findActivePendingInvoice,
  getRemainingMinutes,
  isActivePendingInvoice,
} from '@/lib/billing/pending-checkout';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const PAID_PLANS = [PlanCode.STARTER, PlanCode.PRO, PlanCode.BUSINESS] as const;
type PaidPlanCode = (typeof PAID_PLANS)[number];

function formatWholeEgp(amount: number, locale: SupportedLocale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatStorageDisplay(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${mb} MB`;
}

export function BillingSettings() {
  const locale = useLocale() as SupportedLocale;
  const tBill = useTranslations('billing');
  const tCommon = useTranslations('common');
  const searchParams = useSearchParams();

  const initialUpgrade = searchParams.get('upgrade');
  const initialInterval = searchParams.get('interval');

  const [interval, setInterval] = React.useState<BillingInterval>(
    initialInterval === BillingInterval.ANNUAL
      ? BillingInterval.ANNUAL
      : BillingInterval.MONTHLY,
  );
  const [selectedPlan, setSelectedPlan] = React.useState<PaidPlanCode>(
    initialUpgrade && PAID_PLANS.includes(initialUpgrade as PaidPlanCode)
      ? (initialUpgrade as PaidPlanCode)
      : PlanCode.PRO,
  );
  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [showExpiredInvoices, setShowExpiredInvoices] = React.useState(false);
  const [pendingSandboxAction, setPendingSandboxAction] = React.useState<
    | { kind: 'checkout'; plan: PaidPlanCode; replacePending?: boolean }
    | { kind: 'resume'; invoice: BillingInvoiceDto }
    | null
  >(null);
  const [conflictState, setConflictState] = React.useState<{
    pendingInvoice: BillingInvoiceDto;
    nextPlan: PaidPlanCode;
    nextInterval: BillingInterval;
  } | null>(null);

  const entQuery = useEntitlements();
  const subQuery = useSubscription();
  const invoicesQuery = useBillingInvoices();

  const checkoutMutation = useStartCheckout();
  const cancelPendingMutation = useCancelPendingInvoice();
  const cancelMutation = useCancelSubscription();
  const resumeMutation = useResumeSubscription();
  const simulateExpiryMutation = useSimulateExpiry();

  if (entQuery.isLoading || subQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  const ent = entQuery.data;
  const sub = subQuery.data;

  if (!ent || !sub) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
          <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void entQuery.refetch();
              void subQuery.refetch();
            }}
          >
            {tCommon('retry')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isAnnual = interval === BillingInterval.ANNUAL;
  const hasActivePaidPeriod =
    sub.status !== SubscriptionStatus.TRIALING &&
    sub.status !== SubscriptionStatus.EXPIRED &&
    sub.plan !== PlanCode.FREE &&
    Boolean(sub.currentPeriodEnd) &&
    new Date(sub.currentPeriodEnd!).getTime() > Date.now();

  const isSandbox = ent.billingMode === 'sandbox';
  const isCheckoutPaused = isSandbox && !ent.checkoutEnabled;
  const allInvoices = invoicesQuery.data ?? [];
  const activePendingInvoice = findActivePendingInvoice(allInvoices);
  const expiredInvoicesCount = allInvoices.filter(
    (inv) => inv.status === BillingInvoiceStatus.EXPIRED,
  ).length;
  const visibleInvoices = showExpiredInvoices
    ? allInvoices
    : allInvoices.filter((inv) => inv.status !== BillingInvoiceStatus.EXPIRED);

  const redirectToCheckoutUrl = (url: string) => {
    window.location.assign(url);
  };

  const executeCheckout = async (
    planCode: PaidPlanCode,
    replacePending = false,
  ) => {
    try {
      const session = await checkoutMutation.mutateAsync({
        plan: planCode,
        interval,
        ...(replacePending ? { replacePending: true } : {}),
      });
      setPendingSandboxAction(null);
      setConflictState(null);
      if (session.resumed) {
        toast.info(tBill('pendingCheckout.resumedToast'));
      }
      redirectToCheckoutUrl(session.checkoutUrl);
    } catch (error) {
      const conflictingPending = extractPendingCheckoutConflict(error);
      if (conflictingPending) {
        setPendingSandboxAction(null);
        setConflictState({
          pendingInvoice: conflictingPending,
          nextPlan: planCode,
          nextInterval: interval,
        });
        void invoicesQuery.refetch();
        return;
      }
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleContinuePending = (invoice: BillingInvoiceDto) => {
    if (!invoice.checkoutUrl || isCheckoutPaused) {
      return;
    }
    if (isSandbox) {
      setPendingSandboxAction({ kind: 'resume', invoice });
      return;
    }
    toast.info(tBill('pendingCheckout.resumedToast'));
    redirectToCheckoutUrl(invoice.checkoutUrl);
  };

  const handleCancelPending = async (invoice: BillingInvoiceDto) => {
    try {
      await cancelPendingMutation.mutateAsync(invoice.id);
      toast.success(tBill('pendingCheckout.cancelSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleCheckout = async (planCode: PaidPlanCode) => {
    if (isCheckoutPaused) {
      return;
    }
    setSelectedPlan(planCode);

    if (activePendingInvoice) {
      const sameSelection =
        activePendingInvoice.plan === planCode &&
        activePendingInvoice.interval === interval;

      if (sameSelection && activePendingInvoice.checkoutUrl) {
        handleContinuePending(activePendingInvoice);
        return;
      }

      setConflictState({
        pendingInvoice: activePendingInvoice,
        nextPlan: planCode,
        nextInterval: interval,
      });
      return;
    }

    if (isSandbox) {
      setPendingSandboxAction({ kind: 'checkout', plan: planCode });
      return;
    }
    await executeCheckout(planCode);
  };

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync();
      setCancelDialogOpen(false);
      toast.success(tBill('actions.cancelSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleResume = async () => {
    try {
      await resumeMutation.mutateAsync();
      toast.success(tBill('actions.resumeSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleSimulateExpiry = async () => {
    try {
      await simulateExpiryMutation.mutateAsync();
      toast.success(tBill('actions.devSimulatedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const statusBadgeVariant =
    sub.status === SubscriptionStatus.ACTIVE
      ? 'positive'
      : sub.status === SubscriptionStatus.TRIALING
        ? 'brand'
        : sub.status === SubscriptionStatus.PAST_DUE
          ? 'warning'
          : 'neutral';

  const renderDateSummary = () => {
    if (sub.status === SubscriptionStatus.TRIALING && sub.trialEndsAt) {
      return tBill('dates.trialEndsOn', {
        date: formatCairoDate(sub.trialEndsAt.slice(0, 10), locale),
      });
    }
    if (sub.status === SubscriptionStatus.PAST_DUE && sub.graceEndsAt) {
      return tBill('dates.graceEndsOn', {
        date: formatCairoDate(sub.graceEndsAt.slice(0, 10), locale),
      });
    }
    if (sub.status === SubscriptionStatus.CANCELED && sub.currentPeriodEnd) {
      return tBill('dates.canceledEndsOn', {
        date: formatCairoDate(sub.currentPeriodEnd.slice(0, 10), locale),
      });
    }
    if (sub.status === SubscriptionStatus.ACTIVE && sub.currentPeriodEnd) {
      return tBill('dates.renewsOrEndsOn', {
        date: formatCairoDate(sub.currentPeriodEnd.slice(0, 10), locale),
      });
    }
    return tBill('dates.onFreeBaseline');
  };

  const unitsPercent =
    ent.limits.units !== null
      ? Math.min(100, Math.round((ent.usage.units / ent.limits.units) * 100))
      : 18;
  const propsPercent =
    ent.limits.properties !== null
      ? Math.min(
          100,
          Math.round((ent.usage.properties / ent.limits.properties) * 100),
        )
      : 18;
  const storagePercent = Math.min(
    100,
    Math.round((ent.usage.storageMb / ent.limits.storageMb) * 100),
  );

  const freePlanLimits = PLANS[PlanCode.FREE].limits;
  const wouldExceedFreeAfterCancel =
    (freePlanLimits.properties !== null &&
      ent.usage.properties > freePlanLimits.properties) ||
    (freePlanLimits.units !== null && ent.usage.units > freePlanLimits.units) ||
    ent.usage.storageMb > freePlanLimits.storageMb;

  const cancelDialogDescription = wouldExceedFreeAfterCancel
    ? `${tBill('actions.cancelConfirmDesc')}\n\n${tBill('actions.cancelConfirmOverFreeWarning', {
        properties: ent.usage.properties,
        units: ent.usage.units,
        storage: Math.ceil(ent.usage.storageMb),
      })}`
    : tBill('actions.cancelConfirmDesc');

  return (
    <div className="space-y-6">
      <SandboxBillingBanner
        billingMode={ent.billingMode}
        checkoutEnabled={ent.checkoutEnabled}
      />
      <PendingCheckoutBanner
        invoice={activePendingInvoice}
        onContinue={handleContinuePending}
        onCancel={(inv) => void handleCancelPending(inv)}
        onExpired={() => void invoicesQuery.refetch()}
        continuing={checkoutMutation.isPending}
        canceling={cancelPendingMutation.isPending}
      />
      <PortfolioLimitBanner hideManageLink />

      {/* 1. Current Subscription Status Summary */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0 space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                {tBill('currentPlanLabel')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-display text-xl font-bold sm:text-2xl">
                  {tBill(`plans.${ent.effectivePlan}`)}
                </CardTitle>
                <Badge variant={statusBadgeVariant}>
                  {tBill(`statuses.${sub.status}`)}
                </Badge>
                {sub.interval ? (
                  <Badge variant="outline">
                    {tBill(`intervals.${sub.interval}`)}
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="pt-0.5 text-xs sm:text-sm">
                {renderDateSummary()}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {sub.status === SubscriptionStatus.ACTIVE &&
              sub.plan !== PlanCode.FREE &&
              !sub.cancelAtPeriodEnd ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => setCancelDialogOpen(true)}
                >
                  {tBill('actions.cancelAtPeriodEnd')}
                </Button>
              ) : null}

              {sub.status === SubscriptionStatus.CANCELED &&
              hasActivePaidPeriod ? (
                <Button
                  type="button"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => void handleResume()}
                  disabled={resumeMutation.isPending}
                >
                  {resumeMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>{tBill('actions.resumeSubscription')}</span>
                </Button>
              ) : null}

              <Button
                render={<Link href="/pricing" target="_blank" />}
                nativeButton={false}
                variant="ghost"
                size="sm"
                className="w-full gap-1.5 sm:w-auto"
              >
                <span>{tBill('actions.viewPublicPricing')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 2. Real-Time Portfolio Usage & Plan Caps */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-lg">
            {tBill('usage.title')}
          </CardTitle>
          <CardDescription className="text-xs">
            {tBill('usage.subtitle')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3.5 sm:grid-cols-3">
            {/* Active Units */}
            <div
              className={cn(
                'space-y-2 rounded-xl border p-4',
                ent.isOverUnitLimit
                  ? 'border-destructive/40 bg-destructive/[0.05]'
                  : 'border-border/80 bg-muted/30',
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span>{tBill('usage.units')}</span>
                  {ent.isOverUnitLimit ? (
                    <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                      {tBill('usage.overLimitBadge')}
                    </Badge>
                  ) : null}
                </span>
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    ent.isOverUnitLimit ? 'text-destructive' : 'text-foreground',
                  )}
                >
                  {ent.usage.units} /{' '}
                  {ent.limits.units === null
                    ? tBill('unlimited')
                    : ent.limits.units}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    ent.isOverUnitLimit
                      ? 'bg-destructive'
                      : ent.limits.units !== null &&
                          ent.usage.units >= ent.limits.units
                        ? 'bg-amber-500'
                        : 'bg-brand',
                  )}
                  style={{ width: `${unitsPercent}%` }}
                />
              </div>
            </div>

            {/* Active Properties */}
            <div
              className={cn(
                'space-y-2 rounded-xl border p-4',
                ent.isOverPropertyLimit
                  ? 'border-destructive/40 bg-destructive/[0.05]'
                  : 'border-border/80 bg-muted/30',
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span>{tBill('usage.properties')}</span>
                  {ent.isOverPropertyLimit ? (
                    <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                      {tBill('usage.overLimitBadge')}
                    </Badge>
                  ) : null}
                </span>
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    ent.isOverPropertyLimit
                      ? 'text-destructive'
                      : 'text-foreground',
                  )}
                >
                  {ent.usage.properties} /{' '}
                  {ent.limits.properties === null
                    ? tBill('unlimited')
                    : ent.limits.properties}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    ent.isOverPropertyLimit
                      ? 'bg-destructive'
                      : ent.limits.properties !== null &&
                          ent.usage.properties >= ent.limits.properties
                        ? 'bg-amber-500'
                        : 'bg-brand',
                  )}
                  style={{ width: `${propsPercent}%` }}
                />
              </div>
            </div>

            {/* Attachment Storage */}
            <div
              className={cn(
                'space-y-2 rounded-xl border p-4',
                ent.isOverStorageLimit
                  ? 'border-destructive/40 bg-destructive/[0.05]'
                  : 'border-border/80 bg-muted/30',
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span>{tBill('usage.storage')}</span>
                  {ent.isOverStorageLimit ? (
                    <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                      {tBill('usage.overLimitBadge')}
                    </Badge>
                  ) : null}
                </span>
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    ent.isOverStorageLimit
                      ? 'text-destructive'
                      : 'text-foreground',
                  )}
                  dir="ltr"
                >
                  {ent.usage.storageMb.toFixed(1)} MB /{' '}
                  {formatStorageDisplay(ent.limits.storageMb)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    ent.isOverStorageLimit
                      ? 'bg-destructive'
                      : storagePercent >= 95
                        ? 'bg-amber-500'
                        : 'bg-brand',
                  )}
                  style={{ width: `${storagePercent}%` }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Upgrade or Renew Plan Selector */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <CardTitle className="font-display text-lg">
              {tBill('actions.upgradeOrRenew')}
            </CardTitle>

            <div className="grid w-full grid-cols-2 items-center rounded-xl border border-border/80 bg-muted/60 p-1 sm:inline-flex sm:w-auto">
              <button
                type="button"
                aria-pressed={!isAnnual}
                onClick={() => setInterval(BillingInterval.MONTHLY)}
                className={cn(
                  'min-h-10 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-8 sm:px-3.5',
                  !isAnnual
                    ? 'bg-card text-foreground shadow-xs'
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
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{tBill('actions.annual')}</span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {tBill('actions.saveTwoMonths')}
                </span>
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {PAID_PLANS.map((code) => {
              const def = PLANS[code];
              const price = isAnnual
                ? def.priceEgp.ANNUAL
                : def.priceEgp.MONTHLY;
              const isSelected = selectedPlan === code;
              const isSamePaidPlan = hasActivePaidPeriod && sub.plan === code;
              const isLowerThanActivePaid =
                hasActivePaidPeriod && PLAN_RANK[code] < PLAN_RANK[sub.plan];

              return (
                <div
                  key={code}
                  onClick={() => {
                    if (!isLowerThanActivePaid) setSelectedPlan(code);
                  }}
                  className={cn(
                    'flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-all',
                    isLowerThanActivePaid && 'cursor-not-allowed opacity-55',
                    isSelected
                      ? 'border-brand bg-brand-subtle/35 ring-1 ring-brand'
                      : 'border-border bg-card/70 hover:border-foreground/30',
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-foreground">
                        {tBill(`plans.${code}`)}
                      </h3>
                      {isSamePaidPlan ? (
                        <Badge variant="neutral" className="text-[11px]">
                          {tBill('actions.currentActiveTier')}
                        </Badge>
                      ) : code === PlanCode.PRO ? (
                        <Badge variant="brand" className="text-[11px]">
                          {tBill('upgradeDialog.recommendedBadge')}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                        {formatWholeEgp(price, locale)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {isAnnual
                          ? tBill('actions.perYear')
                          : tBill('actions.perMonth')}
                      </span>
                    </div>

                    <ul className="space-y-1.5 pt-1 text-xs text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {tBill('upgradeDialog.upToUnits', {
                            count: def.limits.units ?? 200,
                          })}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {def.limits.properties === null
                            ? tBill('upgradeDialog.unlimitedProps')
                            : tBill('upgradeDialog.upToProps', {
                                count: def.limits.properties,
                              })}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>{tBill('upgradeDialog.exportsIncluded')}</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-5 pt-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        checkoutMutation.isPending ||
                        isLowerThanActivePaid ||
                        isCheckoutPaused
                      }
                      variant={isSelected ? 'default' : 'outline'}
                      className="h-auto min-h-9 w-full whitespace-normal px-3 py-2 text-center leading-snug"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCheckout(code);
                      }}
                    >
                      {checkoutMutation.isPending && isSelected ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                      ) : (
                        <CreditCard className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {isCheckoutPaused
                          ? tBill('sandbox.checkoutPausedCta')
                          : isSamePaidPlan
                            ? tBill('actions.renewCurrent')
                            : tBill('actions.payViaPaymob', {
                                amount: `${formatWholeEgp(price, locale)} ${locale === 'ar' ? 'ج.م' : 'EGP'}`,
                              })}
                      </span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
            <span>
              Paymob Egypt (Visa / Mastercard / Meeza • Mobile Wallets • Fawry)
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 4. Billing Invoices History (Mobile Cards + Desktop Table) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-display text-lg">
              {tBill('invoices.title')}
            </CardTitle>
            {expiredInvoicesCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setShowExpiredInvoices((prev) => !prev)}
              >
                {showExpiredInvoices
                  ? tBill('pendingCheckout.hideExpiredToggle', {
                      count: expiredInvoicesCount,
                    })
                  : tBill('pendingCheckout.showExpiredToggle', {
                      count: expiredInvoicesCount,
                    })}
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {invoicesQuery.isLoading ? (
            <Skeleton className="h-28 w-full rounded-xl" />
          ) : visibleInvoices.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground sm:text-sm">
              {tBill('invoices.empty')}
            </p>
          ) : (
            <>
              {/* Mobile Card Stack (< md) */}
              <div className="space-y-3 md:hidden">
                {visibleInvoices.map((inv) => {
                  const isActivePending = isActivePendingInvoice(inv);
                  const remainingMin = isActivePending
                    ? getRemainingMinutes(inv.expiresAt)
                    : null;

                  return (
                    <div
                      key={inv.id}
                      className={cn(
                        'space-y-3 rounded-xl border p-4 text-xs',
                        isActivePending
                          ? 'border-brand/40 bg-brand-subtle/25'
                          : 'border-border/80 bg-muted/20',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold" dir="ltr">
                          {inv.number}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              inv.status === BillingInvoiceStatus.PAID
                                ? 'positive'
                                : inv.status === BillingInvoiceStatus.FAILED
                                  ? 'destructive'
                                  : inv.status === BillingInvoiceStatus.EXPIRED
                                    ? 'neutral'
                                    : 'warning'
                            }
                            className="text-[11px]"
                          >
                            {tBill(`invoiceStatuses.${inv.status}`)}
                          </Badge>
                        </div>
                      </div>

                      {isActivePending && remainingMin !== null ? (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-brand">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>
                            {remainingMin <= 1
                              ? tBill('pendingCheckout.expiresSoon')
                              : tBill('pendingCheckout.expiresInMinutes', {
                                  minutes: remainingMin,
                                })}
                          </span>
                        </div>
                      ) : null}

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          {tBill(`plans.${inv.plan}`)} —{' '}
                          {tBill(`intervals.${inv.interval}`)}
                        </span>
                        <span className="font-display text-sm font-bold text-foreground tabular-nums">
                          {formatEgp(inv.amount, locale)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-muted-foreground">
                        <span className="tabular-nums">
                          {formatCairoDate(
                            (inv.paidAt ?? inv.createdAt).slice(0, 10),
                            locale,
                          )}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isActivePending && inv.checkoutUrl && !isCheckoutPaused ? (
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 gap-1 text-xs"
                              onClick={() => handleContinuePending(inv)}
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>{tBill('pendingCheckout.continueCta')}</span>
                            </Button>
                          ) : null}
                          {isActivePending ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={cancelPendingMutation.isPending}
                              className="h-8 gap-1 text-xs"
                              onClick={() => void handleCancelPending(inv)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>{tBill('pendingCheckout.cancelShort')}</span>
                            </Button>
                          ) : (
                            <Button
                              render={
                                <Link href={`/billing/invoices/${inv.id}`} />
                              }
                              nativeButton={false}
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5 text-xs"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>{tBill('invoices.viewInvoice')}</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden overflow-hidden rounded-xl border border-border md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">
                        {tBill('invoices.number')}
                      </TableHead>
                      <TableHead className="text-xs">
                        {tBill('invoices.plan')}
                      </TableHead>
                      <TableHead className="text-xs">
                        {tBill('invoices.amount')}
                      </TableHead>
                      <TableHead className="text-xs">
                        {tBill('invoices.method')}
                      </TableHead>
                      <TableHead className="text-xs">
                        {tBill('invoices.status')}
                      </TableHead>
                      <TableHead className="text-xs">
                        {tBill('invoices.date')}
                      </TableHead>
                      <TableHead className="text-end text-xs">
                        {tCommon('actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleInvoices.map((inv) => {
                      const isActivePending = isActivePendingInvoice(inv);
                      const remainingMin = isActivePending
                        ? getRemainingMinutes(inv.expiresAt)
                        : null;

                      return (
                        <TableRow
                          key={inv.id}
                          className={cn(
                            isActivePending && 'bg-brand-subtle/20',
                          )}
                        >
                          <TableCell
                            className="font-mono text-xs font-semibold"
                            dir="ltr"
                          >
                            {inv.number}
                          </TableCell>
                          <TableCell className="text-xs">
                            {tBill(`plans.${inv.plan}`)} —{' '}
                            {tBill(`intervals.${inv.interval}`)}
                          </TableCell>
                          <TableCell className="text-xs font-semibold tabular-nums">
                            {formatEgp(inv.amount, locale)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {inv.paymentMethodLabel ?? '—'}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="flex flex-col items-start gap-1">
                              <Badge
                                variant={
                                  inv.status === BillingInvoiceStatus.PAID
                                    ? 'positive'
                                    : inv.status === BillingInvoiceStatus.FAILED
                                      ? 'destructive'
                                      : inv.status ===
                                          BillingInvoiceStatus.EXPIRED
                                        ? 'neutral'
                                        : 'warning'
                                }
                                className="text-[11px]"
                              >
                                {tBill(`invoiceStatuses.${inv.status}`)}
                              </Badge>
                              {isActivePending && remainingMin !== null ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-brand">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  <span>
                                    {remainingMin <= 1
                                      ? tBill('pendingCheckout.expiresSoon')
                                      : tBill(
                                          'pendingCheckout.expiresInMinutes',
                                          { minutes: remainingMin },
                                        )}
                                  </span>
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {formatCairoDate(
                              (inv.paidAt ?? inv.createdAt).slice(0, 10),
                              locale,
                            )}
                          </TableCell>
                          <TableCell className="text-end">
                            {isActivePending ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {inv.checkoutUrl && !isCheckoutPaused ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 gap-1 text-xs"
                                    onClick={() => handleContinuePending(inv)}
                                  >
                                    <CreditCard className="h-3.5 w-3.5" />
                                    <span>
                                      {tBill('pendingCheckout.continueCta')}
                                    </span>
                                  </Button>
                                ) : null}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={cancelPendingMutation.isPending}
                                  className="h-8 gap-1 text-xs text-muted-foreground hover:text-destructive"
                                  onClick={() => void handleCancelPending(inv)}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>
                                    {tBill('pendingCheckout.cancelShort')}
                                  </span>
                                </Button>
                              </div>
                            ) : (
                              <Button
                                render={
                                  <Link href={`/billing/invoices/${inv.id}`} />
                                }
                                nativeButton={false}
                                variant="ghost"
                                size="sm"
                                className="h-8 gap-1.5 text-xs"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span>{tBill('invoices.viewInvoice')}</span>
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* 5. Non-production Local Mock Sandbox Helper */}
      {process.env.NODE_ENV !== 'production' ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 shrink-0 text-brand" />
            <span dir="ltr">BILLING_PROVIDER={sub.provider}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-auto min-h-8 w-full whitespace-normal py-1.5 text-xs sm:w-auto"
            disabled={simulateExpiryMutation.isPending}
            onClick={() => void handleSimulateExpiry()}
          >
            {simulateExpiryMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : null}
            <span>{tBill('actions.devSimulateExpiry')}</span>
          </Button>
        </div>
      ) : null}

      <PendingCheckoutConflictDialog
        open={conflictState !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConflictState(null);
        }}
        pendingInvoice={conflictState?.pendingInvoice ?? null}
        requestedPlan={conflictState?.nextPlan ?? null}
        requestedInterval={conflictState?.nextInterval ?? null}
        loading={checkoutMutation.isPending}
        onContinuePending={(inv) => {
          setConflictState(null);
          handleContinuePending(inv);
        }}
        onReplaceAndSwitch={async () => {
          if (!conflictState) return;
          const targetPlan = conflictState.nextPlan;
          setConflictState(null);
          if (isSandbox) {
            setPendingSandboxAction({
              kind: 'checkout',
              plan: targetPlan,
              replacePending: true,
            });
            return;
          }
          await executeCheckout(targetPlan, true);
        }}
      />

      <SandboxCheckoutConfirmDialog
        open={pendingSandboxAction !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingSandboxAction(null);
        }}
        loading={checkoutMutation.isPending}
        onConfirm={async () => {
          if (!pendingSandboxAction) return;
          if (pendingSandboxAction.kind === 'resume') {
            const url = pendingSandboxAction.invoice.checkoutUrl;
            setPendingSandboxAction(null);
            if (url) {
              toast.info(tBill('pendingCheckout.resumedToast'));
              redirectToCheckoutUrl(url);
            }
            return;
          }
          await executeCheckout(
            pendingSandboxAction.plan,
            Boolean(pendingSandboxAction.replacePending),
          );
        }}
      />

      <ConfirmActionDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        title={tBill('actions.cancelConfirmTitle')}
        description={cancelDialogDescription}
        confirmLabel={tBill('actions.cancelAtPeriodEnd')}
        destructive
        loading={cancelMutation.isPending}
        onConfirm={() => void handleCancel()}
      />
    </div>
  );
}
