'use client';

import * as React from 'react';
import {
  BillingInterval,
  BillingInvoiceStatus,
  PLAN_RANK,
  PLANS,
  PlanCode,
  SubscriptionStatus,
  type SupportedLocale,
} from '@pms/shared';
import {
  Check,
  CreditCard,
  ExternalLink,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldCheck,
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
  useCancelSubscription,
  useEntitlements,
  useResumeSubscription,
  useSimulateExpiry,
  useStartCheckout,
  useSubscription,
} from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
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

  const entQuery = useEntitlements();
  const subQuery = useSubscription();
  const invoicesQuery = useBillingInvoices();

  const checkoutMutation = useStartCheckout();
  const cancelMutation = useCancelSubscription();
  const resumeMutation = useResumeSubscription();
  const simulateExpiryMutation = useSimulateExpiry();

  if (entQuery.isLoading || subQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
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

  const handleCheckout = async (planCode: PaidPlanCode) => {
    try {
      const session = await checkoutMutation.mutateAsync({
        plan: planCode,
        interval,
      });
      window.location.assign(session.checkoutUrl);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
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

  const statusTone =
    sub.status === SubscriptionStatus.ACTIVE
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : sub.status === SubscriptionStatus.TRIALING
        ? 'bg-brand-subtle text-brand border-brand/30'
        : sub.status === SubscriptionStatus.PAST_DUE
          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
          : 'bg-muted text-muted-foreground border-border';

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

  return (
    <div className="space-y-6">
      {/* 1. Current Subscription Status Summary */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                {tBill('currentPlanLabel')}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle className="font-display text-2xl font-bold">
                  {tBill(`plans.${ent.effectivePlan}`)}
                </CardTitle>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    statusTone,
                  )}
                >
                  {tBill(`statuses.${sub.status}`)}
                </span>
                {sub.interval ? (
                  <Badge variant="outline" className="text-xs">
                    {tBill(`intervals.${sub.interval}`)}
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="pt-1 text-xs sm:text-sm">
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

              <Button asChild variant="ghost" size="sm" className="gap-1.5">
                <Link href="/pricing" target="_blank">
                  <span>{tBill('actions.viewPublicPricing')}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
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
          <div className="grid gap-4 sm:grid-cols-3">
            {/* Active Units */}
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">
                  {tBill('usage.units')}
                </span>
                <span className="font-semibold text-foreground tabular-nums">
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
                    ent.limits.units !== null &&
                      ent.usage.units >= ent.limits.units
                      ? 'bg-amber-500'
                      : 'bg-brand',
                  )}
                  style={{ width: `${unitsPercent}%` }}
                />
              </div>
            </div>

            {/* Active Properties */}
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">
                  {tBill('usage.properties')}
                </span>
                <span className="font-semibold text-foreground tabular-nums">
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
                    ent.limits.properties !== null &&
                      ent.usage.properties >= ent.limits.properties
                      ? 'bg-amber-500'
                      : 'bg-brand',
                  )}
                  style={{ width: `${propsPercent}%` }}
                />
              </div>
            </div>

            {/* Attachment Storage */}
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">
                  {tBill('usage.storage')}
                </span>
                <span
                  className="font-semibold text-foreground tabular-nums"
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
                    storagePercent >= 95 ? 'bg-amber-500' : 'bg-brand',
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="font-display text-lg">
              {tBill('actions.upgradeOrRenew')}
            </CardTitle>

            <div className="inline-flex items-center rounded-xl border border-border bg-muted/60 p-1">
              <button
                type="button"
                onClick={() => setInterval(BillingInterval.MONTHLY)}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  !isAnnual
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tBill('actions.monthly')}
              </button>
              <button
                type="button"
                onClick={() => setInterval(BillingInterval.ANNUAL)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  isAnnual
                    ? 'bg-card text-foreground shadow-sm'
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
          <div className="grid gap-4 md:grid-cols-3">
            {PAID_PLANS.map((code) => {
              const def = PLANS[code];
              const price = isAnnual
                ? def.priceEgp.ANNUAL
                : def.priceEgp.MONTHLY;
              const isSelected = selectedPlan === code;
              const isSamePaidPlan =
                hasActivePaidPeriod && sub.plan === code;
              const isLowerThanActivePaid =
                hasActivePaidPeriod && PLAN_RANK[code] < PLAN_RANK[sub.plan];

              return (
                <div
                  key={code}
                  onClick={() => {
                    if (!isLowerThanActivePaid) setSelectedPlan(code);
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-colors',
                    isLowerThanActivePaid && 'cursor-not-allowed opacity-55',
                    isSelected
                      ? 'border-brand bg-brand-subtle/30 ring-1 ring-brand'
                      : 'border-border bg-card hover:border-foreground/30',
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-foreground">
                        {tBill(`plans.${code}`)}
                      </h3>
                      {isSamePaidPlan ? (
                        <Badge variant="neutral" className="text-[11px]">
                          {tBill('actions.currentActiveTier')}
                        </Badge>
                      ) : code === PlanCode.PRO ? (
                        <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-semibold text-brand-foreground">
                          {tBill('upgradeDialog.recommendedBadge')}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-baseline gap-1.5">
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
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {tBill('upgradeDialog.upToUnits', {
                            count: def.limits.units ?? 200,
                          })}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          {def.limits.properties === null
                            ? tBill('upgradeDialog.unlimitedProps')
                            : tBill('upgradeDialog.upToProps', {
                                count: def.limits.properties,
                              })}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>{tBill('upgradeDialog.exportsIncluded')}</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-5 pt-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        checkoutMutation.isPending || isLowerThanActivePaid
                      }
                      variant={isSelected ? 'default' : 'outline'}
                      className={cn(
                        'w-full gap-1.5',
                        isSelected &&
                          'bg-brand text-brand-foreground hover:bg-brand/90',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCheckout(code);
                      }}
                    >
                      {checkoutMutation.isPending && isSelected ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CreditCard className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isSamePaidPlan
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

      {/* 4. Billing Invoices History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-lg">
            {tBill('invoices.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invoicesQuery.isLoading ? (
            <Skeleton className="h-28 w-full rounded-xl" />
          ) : !invoicesQuery.data || invoicesQuery.data.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground sm:text-sm">
              {tBill('invoices.empty')}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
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
                  {invoicesQuery.data.map((inv) => (
                    <TableRow key={inv.id}>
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
                        <Badge
                          variant={
                            inv.status === BillingInvoiceStatus.PAID
                              ? 'positive'
                              : inv.status === BillingInvoiceStatus.FAILED
                                ? 'destructive'
                                : 'warning'
                          }
                          className="text-[11px]"
                        >
                          {tBill(`invoiceStatuses.${inv.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatCairoDate(
                          (inv.paidAt ?? inv.createdAt).slice(0, 10),
                          locale,
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1.5 text-xs"
                        >
                          <Link href={`/billing/invoices/${inv.id}`}>
                            <FileText className="h-3.5 w-3.5" />
                            <span>{tBill('invoices.viewInvoice')}</span>
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 5. Non-production Local Mock Sandbox Helper */}
      {process.env.NODE_ENV !== 'production' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-brand" />
            <span>BILLING_PROVIDER={sub.provider}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={simulateExpiryMutation.isPending}
            onClick={() => void handleSimulateExpiry()}
          >
            {simulateExpiryMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            <span>{tBill('actions.devSimulateExpiry')}</span>
          </Button>
        </div>
      ) : null}

      <ConfirmActionDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        title={tBill('actions.cancelConfirmTitle')}
        description={tBill('actions.cancelConfirmDesc')}
        confirmLabel={tBill('actions.cancelAtPeriodEnd')}
        destructive
        loading={cancelMutation.isPending}
        onConfirm={() => void handleCancel()}
      />
    </div>
  );
}
