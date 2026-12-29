'use client';

import * as React from 'react';
import { PlanCode, type SupportedLocale } from '@eirady/shared';
import { Plus, Wrench } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEntitlements } from '@/features/billing/hooks';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';
import { formatCairoDate, formatEgp } from '@/lib/utils';
import { CreateMaintenanceDialog } from './create-maintenance-dialog';
import { useMaintenanceList } from './hooks';
import {
  MaintenanceCategoryBadge,
  MaintenancePriorityBadge,
  MaintenanceStatusBadge,
} from './maintenance-badges';

export function EntityMaintenanceCard({
  propertyId,
  unitId,
  leaseId,
}: {
  propertyId: string;
  unitId?: string;
  leaseId?: string;
}) {
  const t = useTranslations('maintenance');
  const locale = useLocale() as SupportedLocale;
  const entitlements = useEntitlements();
  const listQuery = useMaintenanceList({
    propertyId,
    unitId,
    leaseId,
    limit: 6,
  });

  const [createOpen, setCreateOpen] = React.useState(false);

  const canUseMaintenance = entitlements.data?.features.maintenance ?? false;
  const currentPlan = entitlements.data?.effectivePlan ?? PlanCode.FREE;

  const handleNewClick = () => {
    if (!canUseMaintenance) {
      openUpgradeDialog({
        entitlement: {
          feature: 'maintenance',
          currentPlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return;
    }
    setCreateOpen(true);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wrench className="size-4 text-brand" />
            <span>{t('entitySectionTitle')}</span>
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNewClick}
          >
            <Plus className="size-3.5" />
            <span>{t('newTicketCta')}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {listQuery.isLoading ? (
          <Skeleton className="h-20 w-full rounded-xl" />
        ) : !listQuery.data || listQuery.data.data.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('entityEmpty')}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {listQuery.data.data.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/maintenance/${ticket.id}`}
                className="flex flex-col gap-1.5 rounded-xl border border-border/75 bg-card/70 p-3 transition-colors hover:border-brand/40 hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {ticket.title}
                    </span>
                    <MaintenanceStatusBadge status={ticket.status} />
                    <MaintenancePriorityBadge priority={ticket.priority} />
                    <MaintenanceCategoryBadge category={ticket.category} />
                  </div>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {formatCairoDate(ticket.reportedAt, locale)}
                    {ticket.vendor ? ` • ${ticket.vendor}` : ''}
                  </p>
                </div>

                {ticket.actualCost || ticket.estimatedCost ? (
                  <span className="shrink-0 text-xs font-semibold text-foreground tabular-nums">
                    {formatEgp(
                      ticket.actualCost ?? ticket.estimatedCost ?? '0',
                      locale,
                    )}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </CardContent>

      <CreateMaintenanceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultPropertyId={propertyId}
        defaultUnitId={unitId}
        defaultLeaseId={leaseId}
      />
    </Card>
  );
}
