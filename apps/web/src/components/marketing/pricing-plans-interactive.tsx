'use client';

import * as React from 'react';
import {
  BillingInterval,
  ORDERED_PLANS,
  PlanCode,
  type SupportedLocale,
} from '@eirady/shared';
import {
  Check,
  CreditCard,
  FlaskConical,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  AnimatedValue,
  EIRADY_SPRING,
  MotionCard,
  MotionReveal,
  MotionStagger,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { usePlansCatalog } from '@/features/billing/hooks';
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
  const tBill = useTranslations('billing');
  const copy = PRICING_CONTENT[locale];
  const [interval, setInterval] = React.useState<BillingInterval>(
    BillingInterval.MONTHLY,
  );
  const { data: catalog } = usePlansCatalog();

  const isAnnual = interval === BillingInterval.ANNUAL;
  const isSandbox = catalog?.billingMode === 'sandbox';

  return (
    <div className="space-y-6 sm:space-y-8">
      {isSandbox ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 text-xs leading-relaxed text-amber-950 dark:text-amber-100 sm:items-center"
        >
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300 sm:mt-0" />
          <p>
            <span className="font-bold">
              {tBill('sandbox.pricingNoticeTitle')}:
            </span>{' '}
            {tBill('sandbox.pricingNoticeBody')}
          </p>
        </div>
      ) : null}
      {/* Billing Cadence & Egyptian Payment Rails Bar */}
      <MotionReveal>
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center lg:px-6">
          <div
            role="group"
            aria-label="Billing interval"
            className="grid w-full grid-cols-2 items-center rounded-xl border border-border/80 bg-muted/65 p-1 sm:inline-flex sm:w-auto sm:self-start"
          >
            <button
              type="button"
              aria-pressed={!isAnnual}
              onClick={() => setInterval(BillingInterval.MONTHLY)}
              className={cn(
                'relative flex min-h-9 items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
                !isAnnual
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {!isAnnual ? (
                <motion.span
                  layoutId="pricing-interval-pill"
                  transition={EIRADY_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-card shadow-xs"
                />
              ) : null}
              <span className="relative z-10">{copy.monthlyLabel}</span>
            </button>
            <button
              type="button"
              aria-pressed={isAnnual}
              onClick={() => setInterval(BillingInterval.ANNUAL)}
              className={cn(
                'relative flex min-h-9 flex-wrap items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
                isAnnual
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {isAnnual ? (
                <motion.span
                  layoutId="pricing-interval-pill"
                  transition={EIRADY_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-card shadow-xs"
                />
              ) : null}
              <span className="relative z-10">{copy.annualLabel}</span>
              <motion.span
                key={`save-badge-${isAnnual}`}
                animate={isAnnual ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                className="relative z-10 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 sm:text-[11px]"
              >
                {copy.annualSaveBadge}
              </motion.span>
            </button>
          </div>

          <div className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <span className="font-semibold text-foreground">
              {copy.paymentMethodsLabel}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/75 bg-background/65 px-2.5 py-1 text-[11px] font-medium text-foreground/90 sm:text-xs">
                <CreditCard className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{copy.paymentMethods[0]}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/75 bg-background/65 px-2.5 py-1 text-[11px] font-medium text-foreground/90 sm:text-xs">
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{copy.paymentMethods[1]}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/75 bg-background/65 px-2.5 py-1 text-[11px] font-medium text-foreground/90 sm:text-xs">
                <Store className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{copy.paymentMethods[2]}</span>
              </span>
            </div>
          </div>
        </div>
      </MotionReveal>

      {/* 4-Tier Architectural Plan Grid */}
      <MotionStagger
        stagger={0.07}
        className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-4"
      >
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
            <MotionCard key={plan.code}>
              <article
                className={cn(
                  'relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-6',
                  isPro
                    ? 'glass-dark-showcase text-white ring-1 ring-emerald-400/35'
                    : 'glass-panel-interactive text-card-foreground',
                )}
              >
                {isPro ? (
                  <>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-r from-emerald-400 via-teal-300 to-emerald-500"
                    />
                    <motion.span
                      aria-hidden
                      animate={{ x: ['-100%', '220%'] }}
                      transition={{
                        duration: 3.4,
                        repeat: Infinity,
                        repeatDelay: 2.2,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute top-0 left-0 h-1 w-1/3 bg-linear-to-r from-transparent via-white/80 to-transparent"
                    />
                  </>
                ) : null}

                <div className="space-y-4 sm:space-y-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3
                        className={cn(
                          'font-display text-lg font-bold tracking-tight',
                          isPro ? 'text-white' : 'text-foreground',
                        )}
                      >
                        {planCopy.name}
                      </h3>
                      {planCopy.badge ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                          {planCopy.badge}
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        'text-xs leading-relaxed md:min-h-[2.75rem]',
                        isPro ? 'text-emerald-100/80' : 'text-muted-foreground',
                      )}
                    >
                      {planCopy.audience}
                    </p>
                  </div>

                  {/* Price Ledger Block */}
                  <div
                    className={cn(
                      'rounded-xl border p-3.5 sm:p-4',
                      isPro
                        ? 'border-white/12 bg-white/[0.05]'
                        : 'border-border/80 bg-muted/45',
                    )}
                  >
                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <AnimatedValue
                        valueKey={`${plan.code}-${interval}`}
                        className={cn(
                          'font-display text-3xl font-bold tracking-tight tabular-nums',
                          isPro ? 'text-white' : 'text-foreground',
                        )}
                      >
                        {formatWholeEgp(displayedAmount, locale)}
                      </AnimatedValue>
                      <span
                        className={cn(
                          'text-xs font-medium',
                          isPro
                            ? 'text-emerald-200/85'
                            : 'text-muted-foreground',
                        )}
                      >
                        {isAnnual ? copy.perYearSuffix : copy.perMonthSuffix}
                      </span>
                    </div>
                    <p
                      className={cn(
                        'mt-1 text-[11px] leading-snug tabular-nums',
                        isPro ? 'text-emerald-300/90' : 'text-muted-foreground',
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

                <div className="mt-6 pt-1">
                  <Button
                    render={<Link href={ctaHref} />}
                    nativeButton={false}
                    size="lg"
                    variant={isPro ? 'default' : isFree ? 'outline' : 'default'}
                    className={cn(
                      'h-auto min-h-10 w-full whitespace-normal px-4 py-2.5 text-center text-xs font-semibold leading-snug sm:text-sm',
                      isPro &&
                        'bg-emerald-400 bg-none text-[#062019] shadow-md hover:bg-emerald-300 hover:brightness-100',
                    )}
                  >
                    {isAuthenticated ? planCopy.ctaAuth : planCopy.ctaGuest}
                  </Button>
                </div>
              </article>
            </MotionCard>
          );
        })}
      </MotionStagger>

      {/* Data Ownership & Soft Downgrade Reassurance */}
      <div className="glass-subtle flex items-start gap-3 rounded-xl px-4 py-3.5 text-xs leading-relaxed text-muted-foreground sm:items-center">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand sm:mt-0" />
        <p>{copy.trialGuarantee}</p>
      </div>
    </div>
  );
}
