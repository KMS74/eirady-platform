'use client';

import { PlanCode } from '@eirady/shared';
import { AlertTriangle, ArrowUpRight, CheckCircle2, PauseCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEntitlements } from '@/features/billing/hooks';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';

export interface PortfolioLimitBannerProps {
  /** Hide the secondary "Manage Billing" link when already rendered inside Billing Settings */
  hideManageLink?: boolean;
}

export function PortfolioLimitBanner({
  hideManageLink = false,
}: PortfolioLimitBannerProps) {
  const tBill = useTranslations('billing');
  const { data: ent } = useEntitlements();

  if (!ent || !ent.isOverAnyLimit) {
    return null;
  }

  const exceededParts: string[] = [];
  if (ent.isOverPropertyLimit && ent.limits.properties !== null) {
    exceededParts.push(
      tBill('overLimitBanner.propertiesCount', {
        used: ent.usage.properties,
        limit: ent.limits.properties,
      }),
    );
  }
  if (ent.isOverUnitLimit && ent.limits.units !== null) {
    exceededParts.push(
      tBill('overLimitBanner.unitsCount', {
        used: ent.usage.units,
        limit: ent.limits.units,
      }),
    );
  }
  if (ent.isOverStorageLimit) {
    exceededParts.push(
      tBill('overLimitBanner.storageCount', {
        used: Math.ceil(ent.usage.storageMb),
        limit: ent.limits.storageMb,
      }),
    );
  }

  const details = exceededParts.join(' • ');
  const planName = tBill(`plans.${ent.effectivePlan}`);

  const handleOpenUpgrade = () => {
    openUpgradeDialog({
      entitlement: {
        resource: ent.isOverPropertyLimit
          ? 'properties'
          : ent.isOverUnitLimit
            ? 'units'
            : 'storageMb',
        limit: ent.isOverPropertyLimit
          ? ent.limits.properties
          : ent.isOverUnitLimit
            ? ent.limits.units
            : ent.limits.storageMb,
        current: ent.isOverPropertyLimit
          ? ent.usage.properties
          : ent.isOverUnitLimit
            ? ent.usage.units
            : Math.ceil(ent.usage.storageMb),
        currentPlan: ent.effectivePlan,
        requiredPlan: PlanCode.STARTER,
      },
    });
  };

  return (
    <div
      role="status"
      className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.09] p-4 text-xs text-foreground shadow-xs sm:p-5"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-display text-sm font-bold text-foreground">
                {tBill('overLimitBanner.title', { plan: planName })}
              </h2>
              <p className="leading-relaxed text-muted-foreground">
                {tBill('overLimitBanner.summary', { details })}
              </p>
            </div>
          </div>

          <div className="grid gap-1.5 text-[11px] leading-relaxed sm:ps-6 sm:text-xs">
            <p className="flex items-start gap-1.5 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{tBill('overLimitBanner.working')}</span>
            </p>
            <p className="flex items-start gap-1.5 text-amber-900 dark:text-amber-200">
              <PauseCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{tBill('overLimitBanner.paused')}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:ps-6 lg:ps-0">
          <Button
            type="button"
            size="sm"
            onClick={handleOpenUpgrade}
            className="gap-1.5"
          >
            <span>{tBill('overLimitBanner.upgradeCta')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
          {!hideManageLink ? (
            <Button
              render={<Link href="/settings?tab=billing" />}
              nativeButton={false}
              variant="outline"
              size="sm"
            >
              {tBill('overLimitBanner.manageCta')}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
