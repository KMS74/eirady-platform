'use client';

import * as React from 'react';
import {
  MaintenanceStatus,
  PlanCode,
  type MaintenancePhotoDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  CopyPlus,
  ExternalLink,
  Loader2,
  Play,
  Receipt,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useEntitlements } from '@/features/billing/hooks';
import { InspectionPhotoLightbox } from '@/features/inspections/condition-badge';
import { CreateMaintenanceDialog } from '@/features/maintenance/create-maintenance-dialog';
import {
  useDeleteMaintenance,
  useMaintenanceDetail,
  useRemoveMaintenancePhoto,
  useTransitionMaintenanceStatus,
  useUploadMaintenancePhotos,
} from '@/features/maintenance/hooks';
import {
  CostBearerBadge,
  MaintenanceCategoryBadge,
  MaintenancePriorityBadge,
  MaintenanceStatusBadge,
} from '@/features/maintenance/maintenance-badges';
import { ResolveMaintenanceDialog } from '@/features/maintenance/resolve-maintenance-dialog';
import { localizeApiError } from '@/lib/api/error-messages';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function MaintenanceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const ticketId = params.id;
  const locale = useLocale() as SupportedLocale;
  const t = useTranslations('maintenance');
  const tCommon = useTranslations('common');

  const entitlements = useEntitlements();
  const detailQuery = useMaintenanceDetail(ticketId);
  const transitionMutation = useTransitionMaintenanceStatus();
  const uploadPhotosMutation = useUploadMaintenancePhotos();
  const removePhotoMutation = useRemoveMaintenancePhoto();
  const deleteMutation = useDeleteMaintenance();

  const [resolveOpen, setResolveOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [followUpOpen, setFollowUpOpen] = React.useState(false);
  const [lightboxPhoto, setLightboxPhoto] =
    React.useState<MaintenancePhotoDto | null>(null);

  const canUseMaintenance = entitlements.data?.features.maintenance ?? false;
  const currentPlan = entitlements.data?.effectivePlan ?? PlanCode.FREE;

  const guardFeature = () => {
    if (!canUseMaintenance) {
      openUpgradeDialog({
        entitlement: {
          feature: 'maintenance',
          currentPlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return false;
    }
    return true;
  };

  if (detailQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-sm text-destructive">
            {localizeApiError(detailQuery.error, locale)}
          </p>
          <Link
            href="/maintenance"
            className="text-xs font-medium text-brand hover:underline"
          >
            {t('backToList')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const ticket = detailQuery.data;
  const isTerminal =
    ticket.status === MaintenanceStatus.RESOLVED ||
    ticket.status === MaintenanceStatus.CANCELED;
  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;

  const handleTransition = async (nextStatus: MaintenanceStatus) => {
    if (!guardFeature()) return;
    try {
      await transitionMutation.mutateAsync({
        id: ticket.id,
        status: nextStatus,
      });
      setCancelOpen(false);
      toast.success(t('statusUpdatedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleDelete = async () => {
    if (!guardFeature()) return;
    try {
      await deleteMutation.mutateAsync(ticket.id);
      setDeleteOpen(false);
      toast.success(t('deletedToast'));
      router.push('/maintenance');
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleUploadPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || isTerminal) return;
    if (!guardFeature()) return;
    const files = Array.from(fileList);
    try {
      await uploadPhotosMutation.mutateAsync({ id: ticket.id, files });
      toast.success(t('photosUploadedToast', { count: files.length }));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleRemovePhoto = async (attachmentId: string) => {
    if (isTerminal || !guardFeature()) return;
    try {
      await removePhotoMutation.mutateAsync({ id: ticket.id, attachmentId });
      toast.success(t('photoDeletedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <Link
            href="/maintenance"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="size-3.5" />
            <span>{t('backToList')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              <bdi>{ticket.title}</bdi>
            </h1>
            <MaintenanceStatusBadge status={ticket.status} />
            <MaintenancePriorityBadge priority={ticket.priority} />
          </div>

          <p className="text-xs text-muted-foreground sm:text-sm">
            <bdi>{ticket.propertyName}</bdi>
            {ticket.unitNumber ? (
              <>
                {' '}
                • <bdi>{ticket.unitNumber}</bdi>
              </>
            ) : null}
            {ticket.tenantName ? (
              <>
                {' '}
                • <bdi>{ticket.tenantName}</bdi>
              </>
            ) : null}{' '}
            •{' '}
            <bdi className="tabular-nums">
              {formatCairoDate(ticket.reportedAt, locale)}
            </bdi>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isTerminal ? (
            <>
              {ticket.status === MaintenanceStatus.OPEN ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={transitionMutation.isPending}
                  onClick={() =>
                    void handleTransition(MaintenanceStatus.IN_PROGRESS)
                  }
                >
                  <Play className="size-3.5" />
                  <span>{t('startWorkCta')}</span>
                </Button>
              ) : null}

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (guardFeature()) setResolveOpen(true);
                }}
              >
                <CheckCircle2 className="size-4" />
                <span>{t('resolveAndSettleCta')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (guardFeature()) setCancelOpen(true);
                }}
              >
                <XCircle className="size-4" />
                <span>{t('cancelTicketCta')}</span>
              </Button>

              {ticket.status === MaintenanceStatus.OPEN &&
              !ticket.expenseId &&
              !ticket.depositTransactionId ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={tCommon('delete')}
                  onClick={() => {
                    if (guardFeature()) setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              ) : null}
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (guardFeature()) setFollowUpOpen(true);
              }}
            >
              <CopyPlus className="size-4" />
              <span>{t('createFollowUpCta')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Details & Financial Settlement Summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wrench className="size-4 text-brand" />
              <span>{t('detailsCardTitle')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 p-3.5 text-xs sm:grid-cols-4">
              <div>
                <span className="text-muted-foreground">
                  {t('categoryLabel')}
                </span>
                <div className="mt-1">
                  <MaintenanceCategoryBadge category={ticket.category} />
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">
                  {t('costBearerLabel')}
                </span>
                <div className="mt-1">
                  <CostBearerBadge costBearer={ticket.costBearer} />
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">
                  {t('estimatedCostLabel')}
                </span>
                <p className="mt-1 font-semibold tabular-nums">
                  {ticket.estimatedCost
                    ? formatEgp(ticket.estimatedCost, locale)
                    : '—'}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">
                  {t('actualCostLabel')}
                </span>
                <p className="mt-1 font-semibold tabular-nums">
                  {ticket.actualCost
                    ? formatEgp(ticket.actualCost, locale)
                    : '—'}
                </p>
              </div>
            </div>

            {ticket.vendor ? (
              <div className="text-xs">
                <span className="font-medium text-muted-foreground">
                  {t('vendorLabel')}:{' '}
                </span>
                <span className="font-semibold text-foreground">
                  {ticket.vendor}
                </span>
              </div>
            ) : null}

            {ticket.description ? (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('descriptionLabel')}
                </p>
                <p className="whitespace-pre-wrap rounded-xl bg-muted/25 p-3 text-xs leading-relaxed">
                  {ticket.description}
                </p>
              </div>
            ) : null}

            {ticket.resolutionNotes ? (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('resolutionNotesLabel')}
                </p>
                <p className="whitespace-pre-wrap rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-relaxed">
                  {ticket.resolutionNotes}
                </p>
              </div>
            ) : null}

            {/* Linked Financial Records & Context Links */}
            <div className="flex flex-wrap gap-2 pt-1">
              {ticket.expenseId ? (
                <Link
                  href="/expenses"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand-subtle/40 px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand-subtle/70"
                >
                  <Receipt className="size-3.5" />
                  <span>
                    {ticket.expenseStatus === 'REVERSED'
                      ? t('linkedExpenseReversed')
                      : t('linkedExpenseBadge')}
                  </span>
                  <ExternalLink className="size-3" />
                </Link>
              ) : null}

              {ticket.depositTransactionId && ticket.leaseId ? (
                <Link
                  href={`/leases/${ticket.leaseId}?tab=deposits`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-500/20 dark:text-amber-200"
                >
                  <ShieldAlert className="size-3.5" />
                  <span>
                    {ticket.depositTransactionStatus === 'REVERSED'
                      ? t('linkedDeductionReversed')
                      : t('linkedDeductionBadge')}
                  </span>
                  <ExternalLink className="size-3" />
                </Link>
              ) : null}

              {ticket.leaseId ? (
                <Link
                  href={`/leases/${ticket.leaseId}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <span>{t('openLinkedLease')}</span>
                  <ExternalLink className="size-3" />
                </Link>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Activity Timeline */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4 text-brand" />
              <span>{t('timelineTitle')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ticket.timeline.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t('timelineEmpty')}
              </p>
            ) : (
              ticket.timeline.map((entry) => {
                const afterStatus =
                  typeof entry.afterSnapshot?.status === 'string'
                    ? entry.afterSnapshot.status
                    : null;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-1 border-s-2 border-brand/40 ps-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {entry.action === 'CREATE'
                          ? t('timelineCreated')
                          : afterStatus
                            ? t(`statuses.${afterStatus}`)
                            : t('timelineUpdated')}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatCairoDate(entry.createdAt.slice(0, 10), locale)}
                      </span>
                    </div>
                    {entry.reason && entry.reason !== 'MAINTENANCE_RESOLVED' ? (
                      <p className="text-[11px] text-muted-foreground">
                        {entry.reason}
                      </p>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Photos Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Camera className="size-4 text-brand" />
              <span>{t('photosLabel')}</span>
              <bdi className="text-sm font-medium text-muted-foreground tabular-nums">
                ({ticket.photos.length})
              </bdi>
            </CardTitle>
            {!isTerminal ? (
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50">
                {uploadPhotosMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin text-brand" />
                ) : (
                  <Camera className="size-3.5 text-brand" />
                )}
                <span>{t('addPhotos')}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadPhotosMutation.isPending}
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadPhotos(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {ticket.photos.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t('noPhotosYet')}</p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {ticket.photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative size-24 overflow-hidden rounded-xl border border-border bg-muted/40"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="h-full w-full"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.downloadUrl}
                      alt={photo.originalName}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  {!isTerminal ? (
                    <button
                      type="button"
                      aria-label={tCommon('delete')}
                      onClick={() => void handleRemovePhoto(photo.id)}
                      className="absolute end-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <InspectionPhotoLightbox
        photo={
          lightboxPhoto
            ? {
                ...lightboxPhoto,
                inspectionItemId: null,
                inspectionAddendumId: null,
              }
            : null
        }
        onClose={() => setLightboxPhoto(null)}
      />

      <ResolveMaintenanceDialog
        open={resolveOpen}
        onOpenChange={setResolveOpen}
        ticket={ticket}
      />

      <ConfirmActionDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t('cancelConfirmTitle')}
        description={t('cancelConfirmDesc')}
        confirmLabel={t('cancelTicketCta')}
        destructive
        loading={transitionMutation.isPending}
        onConfirm={() => void handleTransition(MaintenanceStatus.CANCELED)}
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('deleteConfirmTitle')}
        description={t('deleteConfirmDesc')}
        confirmLabel={tCommon('delete')}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
      />

      <CreateMaintenanceDialog
        open={followUpOpen}
        onOpenChange={setFollowUpOpen}
        defaultPropertyId={ticket.propertyId}
        defaultUnitId={ticket.unitId ?? ''}
        defaultLeaseId={ticket.leaseId ?? ''}
        defaultTitle={`${t('followUpPrefix')}: ${ticket.title}`}
        defaultCategory={ticket.category}
        defaultPriority={ticket.priority}
        onCreated={(created) => router.push(`/maintenance/${created.id}`)}
      />
    </div>
  );
}
