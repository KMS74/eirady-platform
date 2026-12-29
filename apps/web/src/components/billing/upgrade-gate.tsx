'use client';

import type { FeatureKey, PlanCode } from '@eirady/shared';
import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';

export interface UpgradeGateProps {
  feature: FeatureKey;
  currentPlan: PlanCode;
  requiredPlan: PlanCode;
  title: string;
  description: string;
}

export function UpgradeGate({
  feature,
  currentPlan,
  requiredPlan,
  title,
  description,
}: UpgradeGateProps) {
  const tBill = useTranslations('billing');

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-subtle text-brand">
          <Lock className="h-5 w-5" />
        </div>
        <div className="max-w-md space-y-1.5">
          <h3 className="font-display text-base font-bold text-foreground">
            {title}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          className="bg-brand text-brand-foreground hover:bg-brand/90"
          onClick={() =>
            openUpgradeDialog({
              entitlement: {
                feature,
                currentPlan,
                requiredPlan,
              },
            })
          }
        >
          {tBill('actions.upgradeOrRenew')}
        </Button>
      </CardContent>
    </Card>
  );
}
