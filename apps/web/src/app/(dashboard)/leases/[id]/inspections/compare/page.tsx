'use client';

import * as React from 'react';
import {
  DepositTransactionType,
  InspectionStatus,
  type InspectionPhotoDto,
  type SupportedLocale,
} from '@pms/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Gauge,
  KeyRound,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  InspectionConditionBadge,
  InspectionPhotoLightbox,
  InspectionStatusBadge,
} from '@/features/inspections/condition-badge';
import { useInspectionComparison } from '@/features/inspections/hooks';
import { RecordDepositDialog } from '@/features/leases/lease-action-dialogs';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

export default function InspectionComparisonPage() {
  const params = useParams<{ id: string }>();
  const leaseId = params.id;
  const locale = useLocale() as SupportedLocale;
  const t = useTranslations('inspections');
  const tCommon = useTranslations('common');

  const comparisonQuery = useInspectionComparison(leaseId);
  const data = comparisonQuery.data;

  const [lightboxPhoto, setLightboxPhoto] =
    React.useState<InspectionPhotoDto | null>(null);
  const [deductDialogOpen, setDeductDialogOpen] = React.useState(false);

  if (comparisonQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (comparisonQuery.isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-sm text-destructive">
            {localizeApiError(comparisonQuery.error, locale)}
          </p>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`/leases/${leaseId}?tab=inspections`} />}
          >
            {tCommon('back')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const canDeductFromDeposit =
    data.moveOut?.status === InspectionStatus.FINALIZED &&
    Number(data.heldDepositBalance) > 0;
  const suggestedReason =
    locale === 'ar'
      ? data.suggestedDeductionReasonAr
      : data.suggestedDeductionReasonEn;

  const meterCards = [
    { key: 'electricity', label: t('electricityMeter'), unit: 'kWh', data: data.meters.electricity },
    { key: 'water', label: t('waterMeter'), unit: 'm³', data: data.meters.water },
    { key: 'gas', label: t('gasMeter'), unit: 'm³', data: data.meters.gas },
  ];

  return (
    <div className="flex flex-col gap-5 print:gap-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <Link
            href={`/leases/${leaseId}?tab=inspections`}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground print:hidden"
          >
            {locale === 'ar' ? (
              <ArrowRight className="size-3.5" />
            ) : (
              <ArrowLeft className="size-3.5" />
            )}
            <span>{t('backToLease')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              {t('comparisonTitle')} — {data.unitNumber}
            </h1>
            {data.worsenedCount > 0 ? (
              <Badge variant="destructive">
                {t('worsenedCountBadge', { count: data.worsenedCount })}
              </Badge>
            ) : (
              <Badge
                variant="neutral"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="me-1 size-3" />
                {t('noWorsenedBadge')}
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground sm:text-sm">
            {data.propertyName} • {data.tenantName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="size-4" />
            <span>{t('printReport')}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={data.worsenedCount > 0 ? 'destructive' : 'default'}
            disabled={!canDeductFromDeposit}
            onClick={() => setDeductDialogOpen(true)}
          >
            <ShieldAlert className="size-4" />
            <span>{t('deductFromDepositCta')}</span>
          </Button>
        </div>
      </div>

      {/* Hint when move-out is not yet finalized */}
      {data.moveOut && data.moveOut.status !== InspectionStatus.FINALIZED ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 print:hidden">
          <span>{t('finalizeMoveOutForDeductionHint')}</span>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <Link
                href={`/leases/${leaseId}/inspections/${data.moveOut.id}`}
              />
            }
          >
            {t('continueDraft')}
          </Button>
        </div>
      ) : null}

      {/* Summary Strip: Meters & Keys & Held Deposit */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {meterCards.map((m) => (
          <Card key={m.key}>
            <CardHeader className="pb-1.5">
              <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Gauge className="size-3.5 text-brand" />
                <span>{m.label}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <div
                className={cn(
                  'font-display text-lg font-bold tabular-nums',
                  m.data.isNegative && 'text-destructive',
                )}
              >
                {m.data.delta !== null ? `${m.data.delta} ${m.unit}` : '—'}
              </div>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t('beforeShort')}: {m.data.moveIn ?? '—'} • {t('afterShort')}:{' '}
                {m.data.moveOut ?? '—'}
              </p>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <KeyRound className="size-3.5 text-brand" />
              <span>{t('keysAndDepositTitle')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <div className="font-display text-lg font-bold text-foreground tabular-nums">
              {formatEgp(data.heldDepositBalance, locale)}
            </div>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {t('keysCount')}: {data.keysDelta.moveIn ?? '—'} →{' '}
              {data.keysDelta.moveOut ?? '—'}
              {data.keysDelta.delta !== null && data.keysDelta.delta < 0
                ? ` (${data.keysDelta.delta})`
                : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Inspection Dates Header */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="border-border/70">
          <CardContent className="flex items-center justify-between gap-2 p-3.5 text-xs">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {t('types.MOVE_IN')}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {data.moveIn
                  ? formatCairoDate(data.moveIn.inspectedAt, locale)
                  : t('notRecordedYet')}
              </span>
            </div>
            {data.moveIn ? (
              <InspectionStatusBadge status={data.moveIn.status} />
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardContent className="flex items-center justify-between gap-2 p-3.5 text-xs">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {t('types.MOVE_OUT')}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {data.moveOut
                  ? formatCairoDate(data.moveOut.inspectedAt, locale)
                  : t('notRecordedYet')}
              </span>
            </div>
            {data.moveOut ? (
              <InspectionStatusBadge status={data.moveOut.status} />
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Side-by-Side Item Comparison */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="size-4 text-brand" />
            <CardTitle className="text-base">
              {t('sideBySideItemsTitle')}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {data.rows.map((row) => (
            <div
              key={row.areaKey}
              className={cn(
                'flex flex-col gap-3 rounded-xl border p-3.5 print:break-inside-avoid',
                row.worsened
                  ? 'border-red-500/40 bg-red-500/[0.04]'
                  : 'border-border/75 bg-card/70',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {row.label}
                </span>
                {row.worsened ? (
                  <Badge variant="destructive" className="gap-1 text-[11px]">
                    <AlertTriangle className="size-3" />
                    <span>{t('worsenedItemBadge')}</span>
                  </Badge>
                ) : null}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {/* Before (Move-in) */}
                <div className="flex flex-col gap-2 rounded-lg bg-muted/35 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {t('beforeShort')} ({t('types.MOVE_IN')})
                    </span>
                    {row.moveInCondition ? (
                      <InspectionConditionBadge condition={row.moveInCondition} />
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                  {row.moveInNotes ? (
                    <p className="text-xs text-muted-foreground">
                      {row.moveInNotes}
                    </p>
                  ) : null}
                  {row.moveInPhotos.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {row.moveInPhotos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="size-16 overflow-hidden rounded-lg border border-border bg-muted"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.downloadUrl}
                            alt={photo.originalName}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* After (Move-out) */}
                <div className="flex flex-col gap-2 rounded-lg bg-muted/35 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {t('afterShort')} ({t('types.MOVE_OUT')})
                    </span>
                    {row.moveOutCondition ? (
                      <InspectionConditionBadge
                        condition={row.moveOutCondition}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                  {row.moveOutNotes ? (
                    <p className="text-xs text-muted-foreground">
                      {row.moveOutNotes}
                    </p>
                  ) : null}
                  {row.moveOutPhotos.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {row.moveOutPhotos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="size-16 overflow-hidden rounded-lg border border-border bg-muted"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.downloadUrl}
                            alt={photo.originalName}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <InspectionPhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />

      {data.moveOut ? (
        <RecordDepositDialog
          open={deductDialogOpen}
          onOpenChange={setDeductDialogOpen}
          leaseId={leaseId}
          defaultType={DepositTransactionType.DEDUCTION}
          defaultReason={suggestedReason}
          sourceInspectionId={data.moveOut.id}
        />
      ) : null}
    </div>
  );
}
