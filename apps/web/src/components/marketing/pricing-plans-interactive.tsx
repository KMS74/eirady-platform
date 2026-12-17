'use client';

import * as React from 'react';
import {
  BillingInterval,
  ORDERED_PLANS,
  PlanCode,
  type SupportedLocale,
} from '@pms/shared';
import { Check, CreditCard, ShieldCheck, Smartphone, Store } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';
import { cn } from '@/lib/utils';

export interface PricingPlansInteractiveProps {
  isAuthenticated: boolean;
}

function formatWholeEgp(amount: number, locale: SupportedLocale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PricingPlansInteractive({
  isAuthenticated,
}: PricingPlansInteractiveProps) {
  const locale = useLocale() as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  const [interval, setInterval] = React.useState<BillingInterval>(
    BillingInterval.MONTHLY,
  );

  const isAnnual = interval === BillingInterval.ANNUAL;

  return (
    <div className="space-y-8">
      {/* Billing Cadence & Egyptian Payment Rails Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:px-6">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex items-center self-start rounded-xl border border-border bg-muted/60 p-1"
        >
          <button
            type="button"
            aria-pressed={!isAnnual}
            onClick={() => setInterval(BillingInterval.MONTHLY)}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
              !isAnnual
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {copy.monthlyLabel}
          </button>
          <button
            type="button"
            aria-pressed={isAnnual}
            onClick={() => setInterval(BillingInterval.ANNUAL)}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
              isAnnual
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span>{copy.annualLabel}</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              {copy.annualSaveBadge}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {copy.paymentMethodsLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-brand" />
            {copy.paymentMethods[0]}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-brand" />
            {copy.paymentMethods[1]}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-brand" />
            {copy.paymentMethods[2]}
          </span>
        </div>
      </div>

      {/* 4-Tier Architectural Plan Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {ORDERED_PLANS.map((plan) => {
          const planCopy = copy.plans[plan.code];
          const isPro = plan.highlighted === true;
          const isFree = plan.code === PlanCode.FREE;
          const displayedAmount = isAnnual
            ? plan.priceEgp.ANNUAL
            : plan.priceEgp.MONTHLY;

          const ctaHref = isAuthenticated
            ? isFree
              ? '/dashboard'
              : `/settings?tab=billing&upgrade=${plan.code}&interval=${interval}`
            : `/register?plan=${plan.code.toLowerCase()}`;

          return (
            <article
              key={plan.code}
              className={cn(
                'flex flex-col justify-between rounded-2xl border p-6 transition-colors',
                isPro
                  ? 'border-emerald-400/35 bg-[#0A1E1A] text-white shadow-xl'
                  : 'border-border bg-card text-card-foreground',
              )}
            >
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={cn(
                        'font-display text-lg font-bold tracking-tight',
                        isPro ? 'text-white' : 'text-foreground',
                      )}
                    >
                      {planCopy.name}
                    </h3>
                    {planCopy.badge ? (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/35">
                        {planCopy.badge}
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={cn(
                      'min-h-[2.75rem] text-xs leading-relaxed',
                      isPro ? 'text-emerald-100/80' : 'text-muted-foreground',
                    )}
                  >
                    {planCopy.audience}
                  </p>
                </div>

                {/* Price Ledger Block */}
                <div
                  className={cn(
                    'rounded-xl border p-4',
                    isPro
                      ? 'border-white/10 bg-[#0F2D27]/80'
                      : 'border-border/80 bg-muted/40',
                  )}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        'font-display text-3xl font-bold tracking-tight tabular-nums',
                        isPro ? 'text-white' : 'text-foreground',
                      )}
                    >
                      {formatWholeEgp(displayedAmount, locale)}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium',
                        isPro ? 'text-emerald-200/80' : 'text-muted-foreground',
                      )}
                    >
                      {isAnnual ? copy.perYearSuffix : copy.perMonthSuffix}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'mt-1 text-[11px] tabular-nums',
                      isPro ? 'text-emerald-300/85' : 'text-muted-foreground',
                    )}
                  >
                    {isFree
                      ? copy.freeForeverNote
                      : isAnnual
                        ? copy.billedAnnuallyNote
                        : `${formatWholeEgp(plan.priceEgp.ANNUAL, locale)} ${copy.perYearSuffix}`}
                  </p>
                </div>

                {/* Tier Highlights */}
                <ul className="space-y-2.5 text-xs leading-relaxed">
                  {planCopy.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0',
                          isPro ? 'text-emerald-400' : 'text-brand',
                        )}
                      />
                      <span
                        className={
                          isPro ? 'text-emerald-50/95' : 'text-foreground/90'
                        }
                      >
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <Button
                  asChild
                  size="lg"
                  variant={isPro ? 'default' : isFree ? 'outline' : 'default'}
                  className={cn(
                    'h-10 w-full text-xs font-semibold sm:text-sm',
                    isPro
                      ? 'bg-emerald-500 text-[#061814] hover:bg-emerald-400'
                      : !isFree
                        ? 'bg-brand text-brand-foreground hover:bg-brand/90'
                        : '',
                  )}
                >
                  <Link href={ctaHref}>
                    {isAuthenticated ? planCopy.ctaAuth : planCopy.ctaGuest}
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Data Ownership & Soft Downgrade Reassurance */}
      <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-card/70 px-4 py-3.5 text-xs text-muted-foreground sm:items-center">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand sm:mt-0" />
        <p>{copy.trialGuarantee}</p>
      </div>
    </div>
  );
}
