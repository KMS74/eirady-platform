'use client';

import * as React from 'react';
import {
  InspectionType,
  LeaseStatus,
  PlanCode,
  type LeaseDetailDto,
  type SupportedLocale,
  type UnitInspectionSummaryDto,
} from '@eirady/shared';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  CopyPlus,
  Gauge,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Plus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { UpgradeGate } from '@/components/billing/upgrade-gate';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEntitlements } from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';
import { cn, formatCairoDate } from '@/lib/utils';
import { InspectionStatusBadge } from './condition-badge';
import { useCreateInspection, useLeaseInspections } from './hooks';

export function LeaseInspectionsTab({ lease }: { lease: LeaseDetailDto }) {
  const t = useTranslations('inspections');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const entitlementsQuery = useEntitlements();
  const inspectionsQuery = useLeaseInspections(lease.id);
  const createMutation = useCreateInspection();

  const canUseInspections =
    entitlementsQuery.data?.features.unitInspections ?? false;
  const currentPlan = entitlementsQuery.data?.effectivePlan ?? PlanCode.FREE;

  const data = inspectionsQuery.data;
  const moveIn = data?.moveIn ?? null;
  const moveOut = data?.moveOut ?? null;
  const periodicList = data?.periodic ?? [];
  const hasAnyExisting = Boolean(moveIn || moveOut || periodicList.length > 0);

  const handleStart = async (
    type: InspectionType,
    cloneFromPreviousUnitInspection = false,
  ) => {
    if (!canUseInspections) {
      openUpgradeDialog({
        entitlement: {
          feature: 'unitInspections',
          currentPlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return;
    }

    try {
      const created = await createMutation.mutateAsync({
        leaseId: lease.id,
        payload: {
          type,
          ...(cloneFromPreviousUnitInspection
            ? { cloneFromPreviousUnitInspection: true }
            : {}),
        },
      });
      router.push(`/leases/${lease.id}/inspections/${created.id}`);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (inspectionsQuery.isLoading || entitlementsQuery.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-52 rounded-2xl" />
        <Skeleton className="h-52 rounded-2xl" />
      </div>
    );
  }

  // Soft-downgrade friendly: show UpgradeGate only when on FREE and no historical inspections exist
  if (!canUseInspections && !hasAnyExisting) {
    return (
      <UpgradeGate
        feature="unitInspections"
        currentPlan={currentPlan}
        requiredPlan={PlanCode.STARTER}
        title={t('upgradeGate.title')}
        description={t('upgradeGate.description')}
      />
    );
  }

  const moveOutBlockedOnDraft = lease.status === LeaseStatus.DRAFT;

  const renderCard = (
    type: InspectionType,
    inspection: UnitInspectionSummaryDto | null,
  ) => {
    const isMoveIn = type === InspectionType.MOVE_IN;
    const Icon = isMoveIn ? LogIn : LogOut;
    const disabledCreate = !isMoveIn && moveOutBlockedOnDraft;

    return (
      <Card className="flex flex-col justify-between">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                <Icon className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">
                  {t(`types.${type}`)}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {t(`typeDescriptions.${type}`)}
                </p>
              </div>
            </div>
            {inspection ? (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {inspection.tenantSignedAt ? (
                  <Badge
                    variant="neutral"
                    className="gap-1 border-emerald-500/35 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="size-3" />
                    <span>{t('tenantSignedBadge')}</span>
                  </Badge>
                ) : null}
                <InspectionStatusBadge status={inspection.status} />
              </div>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4">
          {inspection ? (
            <>
              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-muted/35 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    {t('inspectedAt')}
                  </span>
                  <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                    {formatCairoDate(inspection.inspectedAt, locale)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('photosCountLabel')}
                  </span>
                  <p className="mt-0.5 flex items-center gap-1 font-semibold text-foreground tabular-nums">
                    <Camera className="size-3.5 text-brand" />
                    <span>{inspection.photosCount}</span>
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('metersShort')}
                  </span>
                  <p className="mt-0.5 flex items-center gap-1 font-medium text-foreground tabular-nums">
                    <Gauge className="size-3.5 text-muted-foreground" />
                    <span>
                      {[
                        inspection.electricityMeter,
                        inspection.waterMeter,
                        inspection.gasMeter,
                      ].filter((v) => v !== null).length}
                      /3
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('keysCount')}
                  </span>
                  <p className="mt-0.5 flex items-center gap-1 font-medium text-foreground tabular-nums">
                    <KeyRound className="size-3.5 text-muted-foreground" />
                    <span>{inspection.keysCount ?? '—'}</span>
                  </p>
                </div>
              </div>

              {inspection.damagedOrMissingCount > 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  <span>
                    {t('damagedOrMissingSummary', {
                      count: inspection.damagedOrMissingCount,
                    })}
                  </span>
                </div>
              ) : null}

              <Link
                href={`/leases/${lease.id}/inspections/${inspection.id}`}
                className={cn(
                  buttonVariants({
                    variant:
                      inspection.status === 'DRAFT' ? 'default' : 'outline',
                    size: 'sm',
                  }),
                  'w-full',
                )}
              >
                <ClipboardCheck className="size-4" />
                <span>
                  {inspection.status === 'DRAFT'
                    ? t('continueDraft')
                    : t('viewReport')}
                </span>
              </Link>
            </>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {disabledCreate
                  ? t('moveOutRequiresActiveLease')
                  : t(`emptyCardHint.${type}`)}
              </p>
              <div className="flex flex-col gap-2">
                {isMoveIn && data?.previousUnitTemplate ? (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="w-full"
                    disabled={createMutation.isPending}
                    onClick={() => void handleStart(type, true)}
                  >
                    {createMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <CopyPlus className="size-4" />
                    )}
                    <span>
                      {t('startFromPreviousTemplateCta', {
                        count: data.previousUnitTemplate.itemsCount,
                      })}
                    </span>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant={
                    isMoveIn && !data?.previousUnitTemplate
                      ? 'default'
                      : 'outline'
                  }
                  size="sm"
                  className="w-full"
                  disabled={disabledCreate || createMutation.isPending}
                  onClick={() => void handleStart(type, false)}
                >
                  {createMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  <span>{t(`startCta.${type}`)}</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Side-by-Side Comparison Banner */}
      {data?.canCompare ? (
        <Card className="border-brand/30 bg-brand-subtle/25">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
                <ArrowLeftRight className="size-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {t('comparisonBannerTitle')}
                  </h3>
                  {data.worsenedCount > 0 ? (
                    <Badge variant="destructive" className="text-[11px]">
                      {t('worsenedCountBadge', { count: data.worsenedCount })}
                    </Badge>
                  ) : (
                    <Badge
                      variant="neutral"
                      className="border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
                    >
                      {t('noWorsenedBadge')}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('comparisonBannerSubtitle')}
                </p>
              </div>
            </div>

            <Link
              href={`/leases/${lease.id}/inspections/compare`}
              className={cn(buttonVariants({ size: 'sm' }), 'shrink-0')}
            >
              <ArrowLeftRight className="size-4" />
              <span>{t('openComparison')}</span>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {renderCard(InspectionType.MOVE_IN, moveIn)}
        {renderCard(InspectionType.MOVE_OUT, moveOut)}
      </div>

      {/* Periodic / Mid-Lease Inspections (Milestone 2F) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                <CalendarCheck2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">
                  {t('periodicSectionTitle')}
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {t('periodicSectionSubtitle')}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                lease.status !== LeaseStatus.ACTIVE || createMutation.isPending
              }
              onClick={() => void handleStart(InspectionType.PERIODIC, false)}
            >
              {createMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              <span>{t('startPeriodicCta')}</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {periodicList.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">
              {lease.status === LeaseStatus.ACTIVE
                ? t('periodicEmptyHint')
                : t('periodicRequiresActiveLease')}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {periodicList.map((insp) => (
                <div
                  key={insp.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/75 bg-card/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatCairoDate(insp.inspectedAt, locale)}
                    </span>
                    <InspectionStatusBadge status={insp.status} />
                    {insp.tenantSignedAt ? (
                      <Badge
                        variant="neutral"
                        className="gap-1 border-emerald-500/35 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="size-3" />
                        <span>{t('tenantSignedBadge')}</span>
                      </Badge>
                    ) : null}
                    <span className="text-muted-foreground tabular-nums">
                      {t('photosCountLabel')}: {insp.photosCount}
                    </span>
                    {insp.damagedOrMissingCount > 0 ? (
                      <Badge variant="destructive" className="text-[11px]">
                        {t('damagedOrMissingSummary', {
                          count: insp.damagedOrMissingCount,
                        })}
                      </Badge>
                    ) : null}
                  </div>

                  <Link
                    href={`/leases/${lease.id}/inspections/${insp.id}`}
                    className={cn(
                      buttonVariants({
                        variant:
                          insp.status === 'DRAFT' ? 'default' : 'outline',
                        size: 'sm',
                      }),
                      'shrink-0',
                    )}
                  >
                    <ClipboardCheck className="size-3.5" />
                    <span>
                      {insp.status === 'DRAFT'
                        ? t('continueDraft')
                        : t('viewReport')}
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
