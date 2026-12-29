'use client';

import { SubscriptionStatus } from '@eirady/shared';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEntitlements } from '@/features/billing/hooks';

export function SubscriptionBanner() {
  const tBill = useTranslations('billing');
  const { data: ent } = useEntitlements();

  if (!ent) {
    return null;
  }

  // Urgent Past-Due / Grace Window Warning Banner
  if (
    ent.status === SubscriptionStatus.PAST_DUE ||
    (ent.daysRemainingInGrace !== null && ent.daysRemainingInGrace > 0)
  ) {
    const days = Math.max(1, ent.daysRemainingInGrace ?? 1);
    return (
      <div className="border-b border-amber-500/30 bg-amber-500/12 px-3 py-2 text-xs text-amber-950 dark:text-amber-200 sm:px-6 lg:px-8 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-2 font-medium sm:items-center">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 sm:mt-0" />
            <span>{tBill('banners.pastDueMessage', { days })}</span>
          </div>
          <Link
            href="/settings?tab=billing"
            className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
          >
            {tBill('banners.pastDueCta')}
          </Link>
        </div>
      </div>
    );
  }

  // Active Pro Trial Countdown Banner
  if (
    ent.status === SubscriptionStatus.TRIALING &&
    ent.daysRemainingInTrial !== null &&
    ent.daysRemainingInTrial > 0
  ) {
    const days = ent.daysRemainingInTrial;
    return (
      <div className="border-b border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-2 text-xs text-foreground sm:px-6 lg:px-8 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand sm:mt-0" />
            <span>
              {days <= 1
                ? tBill('banners.trialLastDay')
                : tBill('banners.trialMessage', { days })}
            </span>
          </div>
          <Link
            href="/settings?tab=billing"
            className="shrink-0 py-1 font-semibold text-brand underline-offset-4 hover:underline"
          >
            {tBill('banners.trialCta')}
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
