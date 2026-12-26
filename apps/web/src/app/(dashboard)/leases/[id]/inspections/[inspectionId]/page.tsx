'use client';

import * as React from 'react';
import {
  getInspectionItemLabel,
  InspectionStatus,
  ItemCondition,
  type InspectionPhotoDto,
  type ItemCondition as ItemConditionValue,
  type SupportedLocale,
} from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Gauge,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  InspectionConditionBadge,
  InspectionPhotoLightbox,
  InspectionStatusBadge,
} from '@/features/inspections/condition-badge';
import {
  useDeleteInspection,
  useFinalizeInspection,
  useInspectionDetail,
  useRemoveInspectionPhoto,
  useUpdateInspection,
  useUploadInspectionPhotos,
  useUpsertInspectionItems,
} from '@/features/inspections/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate } from '@/lib/utils';

const CONDITIONS: readonly ItemConditionValue[] = [
  ItemCondition.GOOD,
  ItemCondition.FAIR,
  ItemCondition.DAMAGED,
  ItemCondition.MISSING,
  ItemCondition.NOT_APPLICABLE,
];

interface EditableItemDraft {
  id?: string;
  areaKey: string;
  label: string;
  condition: ItemConditionValue;
  notes: string;
  sortOrder: number;
  photos: InspectionPhotoDto[];
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export default function InspectionDetailPage() {
  const params = useParams<{ id: string; inspectionId: string }>();
  const router = useRouter();
  const leaseId = params.id;
  const inspectionId = params.inspectionId;
  const locale = useLocale() as SupportedLocale;
  const t = useTranslations('inspections');
  const tCommon = useTranslations('common');

  const detailQuery = useInspectionDetail(inspectionId);
  const updateMutation = useUpdateInspection();
  const upsertItemsMutation = useUpsertInspectionItems();
  const uploadPhotosMutation = useUploadInspectionPhotos();
  const removePhotoMutation = useRemoveInspectionPhoto();
  const finalizeMutation = useFinalizeInspection();
  const deleteMutation = useDeleteInspection();

  const inspection = detailQuery.data;
  const isDraft = inspection?.status === InspectionStatus.DRAFT;

  const [inspectedAt, setInspectedAt] = React.useState('');
  const [electricityMeter, setElectricityMeter] = React.useState('');
  const [waterMeter, setWaterMeter] = React.useState('');
  const [gasMeter, setGasMeter] = React.useState('');
  const [keysCount, setKeysCount] = React.useState('');
  const [generalNotes, setGeneralNotes] = React.useState('');
  const [items, setItems] = React.useState<EditableItemDraft[]>([]);
  const [isDirty, setIsDirty] = React.useState(false);

  const [newCustomLabel, setNewCustomLabel] = React.useState('');
  const [uploadingTarget, setUploadingTarget] = React.useState<string | null>(
    null,
  );
  const [lightboxPhoto, setLightboxPhoto] =
    React.useState<InspectionPhotoDto | null>(null);
  const [finalizeOpen, setFinalizeOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const hydratedSignatureRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!inspection) return;
    const signature = `${inspection.id}:${inspection.updatedAt}:${inspection.items.length}:${inspection.photosCount}`;
    if (hydratedSignatureRef.current === signature) return;

    // If user is mid-edit and only photos changed, merge fresh photos without wiping unsaved text
    if (hydratedSignatureRef.current && isDirty) {
      setItems((prev) =>
        prev.map((row) => {
          const fresh = inspection.items.find((i) => i.areaKey === row.areaKey);
          return fresh ? { ...row, id: fresh.id, photos: fresh.photos } : row;
        }),
      );
      hydratedSignatureRef.current = signature;
      return;
    }

    setInspectedAt(inspection.inspectedAt);
    setElectricityMeter(inspection.electricityMeter ?? '');
    setWaterMeter(inspection.waterMeter ?? '');
    setGasMeter(inspection.gasMeter ?? '');
    setKeysCount(
      inspection.keysCount !== null ? String(inspection.keysCount) : '',
    );
    setGeneralNotes(inspection.generalNotes ?? '');
    setItems(
      inspection.items.map((item) => ({
        id: item.id,
        areaKey: item.areaKey,
        label: item.label,
        condition: item.condition,
        notes: item.notes ?? '',
        sortOrder: item.sortOrder,
        photos: item.photos,
      })),
    );
    setIsDirty(false);
    hydratedSignatureRef.current = signature;
  }, [inspection, isDirty]);

  const handleSave = async (): Promise<boolean> => {
    if (!inspection || !isDraft) return true;
    try {
      await updateMutation.mutateAsync({
        inspectionId: inspection.id,
        payload: {
          inspectedAt: inspectedAt || undefined,
          electricityMeter: parseNullableNumber(electricityMeter),
          waterMeter: parseNullableNumber(waterMeter),
          gasMeter: parseNullableNumber(gasMeter),
          keysCount: keysCount.trim()
            ? Math.max(0, Math.min(100, Number.parseInt(keysCount, 10) || 0))
            : null,
          generalNotes: generalNotes.trim() || null,
        },
      });
      await upsertItemsMutation.mutateAsync({
        inspectionId: inspection.id,
        items: items.map((item, idx) => ({
          areaKey: item.areaKey,
          label: item.label.trim() || item.areaKey,
          condition: item.condition,
          notes: item.notes.trim() || null,
          sortOrder: idx,
        })),
      });
      setIsDirty(false);
      toast.success(t('savedToast'));
      return true;
    } catch (error) {
      toast.error(localizeApiError(error, locale));
      return false;
    }
  };

  const handleAddCustomItem = async () => {
    const label = newCustomLabel.trim();
    if (!label || !inspection || !isDraft) return;
    const slug = `CUSTOM_${Date.now().toString(36).toUpperCase()}`;
    const nextItems: EditableItemDraft[] = [
      ...items,
      {
        areaKey: slug,
        label,
        condition: ItemCondition.GOOD,
        notes: '',
        sortOrder: items.length,
        photos: [],
      },
    ];
    setItems(nextItems);
    setNewCustomLabel('');
    try {
      const updated = await upsertItemsMutation.mutateAsync({
        inspectionId: inspection.id,
        items: nextItems.map((item, idx) => ({
          areaKey: item.areaKey,
          label: item.label.trim() || item.areaKey,
          condition: item.condition,
          notes: item.notes.trim() || null,
          sortOrder: idx,
        })),
      });
      setItems(
        updated.items.map((item) => ({
          id: item.id,
          areaKey: item.areaKey,
          label: item.label,
          condition: item.condition,
          notes: item.notes ?? '',
          sortOrder: item.sortOrder,
          photos: item.photos,
        })),
      );
      toast.success(t('customItemAdded'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleRemoveCustomItem = (areaKey: string) => {
    setItems((prev) => prev.filter((item) => item.areaKey !== areaKey));
    setIsDirty(true);
  };

  const handleUploadPhotos = async (
    fileList: FileList | null,
    inspectionItemId?: string | null,
  ) => {
    if (!fileList || fileList.length === 0 || !inspection || !isDraft) return;
    const files = Array.from(fileList);
    const targetKey = inspectionItemId ?? '__general__';
    setUploadingTarget(targetKey);
    try {
      await uploadPhotosMutation.mutateAsync({
        inspectionId: inspection.id,
        files,
        inspectionItemId: inspectionItemId ?? null,
      });
      toast.success(t('photosUploaded', { count: files.length }));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleDeletePhoto = async (attachmentId: string) => {
    if (!inspection || !isDraft) return;
    try {
      await removePhotoMutation.mutateAsync({
        inspectionId: inspection.id,
        attachmentId,
      });
      toast.success(t('photoDeleted'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleFinalize = async () => {
    if (!inspection) return;
    if (isDirty) {
      const saved = await handleSave();
      if (!saved) return;
    }
    try {
      await finalizeMutation.mutateAsync(inspection.id);
      setFinalizeOpen(false);
      toast.success(t('finalizedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleDeleteDraft = async () => {
    if (!inspection) return;
    try {
      await deleteMutation.mutateAsync(inspection.id);
      setDeleteOpen(false);
      toast.success(t('deletedToast'));
      router.push(`/leases/${leaseId}?tab=inspections`);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !inspection) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-sm text-destructive">
            {localizeApiError(detailQuery.error, locale)}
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

  const isSaving = updateMutation.isPending || upsertItemsMutation.isPending;

  return (
    <div className="flex flex-col gap-5 print:gap-4">
      {/* Header Toolbar */}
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
              {t(`types.${inspection.type}`)} —{' '}
              <bdi>{inspection.unitNumber}</bdi>
            </h1>
            <InspectionStatusBadge status={inspection.status} />
          </div>

          <p className="text-xs text-muted-foreground sm:text-sm">
            <bdi>{inspection.propertyName}</bdi> •{' '}
            <bdi>{inspection.tenantName}</bdi> •{' '}
            <bdi className="tabular-nums">
              {formatCairoDate(inspection.inspectedAt, locale)}
            </bdi>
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

          {isDraft ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || !isDirty}
                onClick={() => void handleSave()}
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>{tCommon('save')}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={finalizeMutation.isPending || isSaving}
                onClick={() => setFinalizeOpen(true)}
              >
                <Lock className="size-4" />
                <span>{t('finalizeAction')}</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label={t('deleteDraftAction')}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Finalized Lock Banner */}
      {!isDraft ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-brand/30 bg-brand-subtle/35 px-4 py-3 text-xs text-foreground">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" />
          <div className="space-y-0.5">
            <p className="font-semibold">{t('finalizedBannerTitle')}</p>
            <p className="text-muted-foreground">
              {t('finalizedBannerDesc', {
                date: inspection.finalizedAt
                  ? formatCairoDate(inspection.finalizedAt.slice(0, 10), locale)
                  : formatCairoDate(inspection.inspectedAt, locale),
              })}
            </p>
          </div>
        </div>
      ) : null}

      {/* Card 1: Inspection Date, Utility Meters, Keys & General Photos */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Gauge className="size-4 text-brand" />
            <CardTitle className="text-base">{t('metersAndKeysTitle')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">{t('inspectedAt')}</Label>
              <DatePicker
                value={inspectedAt}
                disabled={!isDraft}
                onChange={(val) => {
                  setInspectedAt(val);
                  setIsDirty(true);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="meter-electricity" className="text-xs">
                {t('electricityMeter')}
              </Label>
              <InputGroup>
                <InputGroupInput
                  id="meter-electricity"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  disabled={!isDraft}
                  value={electricityMeter}
                  onChange={(e) => {
                    setElectricityMeter(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="0.00"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>kWh</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="meter-water" className="text-xs">
                {t('waterMeter')}
              </Label>
              <InputGroup>
                <InputGroupInput
                  id="meter-water"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  disabled={!isDraft}
                  value={waterMeter}
                  onChange={(e) => {
                    setWaterMeter(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="0.00"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>m³</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="meter-gas" className="text-xs">
                {t('gasMeter')}
              </Label>
              <InputGroup>
                <InputGroupInput
                  id="meter-gas"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  disabled={!isDraft}
                  value={gasMeter}
                  onChange={(e) => {
                    setGasMeter(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="0.00"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>m³</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="keys-count" className="text-xs">
                {t('keysCount')}
              </Label>
              <InputGroup>
                <InputGroupInput
                  id="keys-count"
                  type="number"
                  min="0"
                  max="100"
                  dir="ltr"
                  disabled={!isDraft}
                  value={keysCount}
                  onChange={(e) => {
                    setKeysCount(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="0"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <KeyRound className="size-3.5 text-muted-foreground" />
                </InputGroupAddon>
              </InputGroup>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="general-notes" className="text-xs">
              {t('generalNotes')}
            </Label>
            <Textarea
              id="general-notes"
              rows={2}
              disabled={!isDraft}
              value={generalNotes}
              onChange={(e) => {
                setGeneralNotes(e.target.value);
                setIsDirty(true);
              }}
              placeholder={t('generalNotesPlaceholder')}
              className="resize-none"
            />
          </div>

          {/* General / Meter Photos */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t('generalPhotosLabel')} ({inspection.generalPhotos.length})
              </span>
              {isDraft ? (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-brand/50 hover:bg-muted/50 print:hidden">
                  {uploadingTarget === '__general__' ? (
                    <Loader2 className="size-3.5 animate-spin text-brand" />
                  ) : (
                    <Camera className="size-3.5 text-brand" />
                  )}
                  <span>{t('addPhotos')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingTarget !== null}
                    className="sr-only"
                    onChange={(e) => {
                      void handleUploadPhotos(e.target.files, null);
                      e.target.value = '';
                    }}
                  />
                </label>
              ) : null}
            </div>

            {inspection.generalPhotos.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {inspection.generalPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative size-20 overflow-hidden rounded-xl border border-border bg-muted/40"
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
                    {isDraft ? (
                      <button
                        type="button"
                        aria-label={tCommon('delete')}
                        onClick={() => void handleDeletePhoto(photo.id)}
                        className="absolute end-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white opacity-90 transition-opacity hover:bg-destructive print:hidden"
                      >
                        <X className="size-3" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Unit Condition Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">{t('checklistTitle')}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {t('checklistSubtitle')}
              </p>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {t('itemsCountLabel', { count: items.length })}
            </span>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {items.map((item, idx) => {
            const isCustom = item.areaKey.startsWith('CUSTOM_');
            const displayLabel = getInspectionItemLabel(
              item.areaKey,
              item.label,
              locale,
            );
            const isItemUploading =
              Boolean(item.id) && uploadingTarget === item.id;

            return (
              <div
                key={item.areaKey}
                className="flex flex-col gap-3 rounded-xl border border-border/75 bg-card/70 p-3.5 print:break-inside-avoid"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {displayLabel}
                    </span>
                    {isCustom && isDraft ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground hover:text-destructive print:hidden"
                        aria-label={tCommon('delete')}
                        onClick={() => handleRemoveCustomItem(item.areaKey)}
                      >
                        <X className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>

                  {/* Condition Selector (interactive on DRAFT, badge on FINALIZED/print) */}
                  {isDraft ? (
                    <div
                      role="radiogroup"
                      aria-label={displayLabel}
                      className="flex flex-wrap gap-1 print:hidden"
                    >
                      {CONDITIONS.map((cond) => {
                        const selected = item.condition === cond;
                        return (
                          <button
                            key={cond}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              setItems((prev) =>
                                prev.map((row) =>
                                  row.areaKey === item.areaKey
                                    ? { ...row, condition: cond }
                                    : row,
                                ),
                              );
                              setIsDirty(true);
                            }}
                            className={cn(
                              'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                              selected
                                ? cond === ItemCondition.GOOD
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : cond === ItemCondition.FAIR
                                    ? 'border-amber-500 bg-amber-500 text-white'
                                    : cond === ItemCondition.DAMAGED ||
                                        cond === ItemCondition.MISSING
                                      ? 'border-destructive bg-destructive text-destructive-foreground'
                                      : 'border-foreground bg-foreground text-background'
                                : 'border-border bg-background text-muted-foreground hover:border-brand/40 hover:text-foreground',
                            )}
                          >
                            {t(`conditions.${cond}`)}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <InspectionConditionBadge condition={item.condition} />
                  )}

                  {/* Print-only badge while DRAFT */}
                  {isDraft ? (
                    <div className="hidden print:block">
                      <InspectionConditionBadge condition={item.condition} />
                    </div>
                  ) : null}
                </div>

                {/* Item notes + item photo upload */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {isDraft ? (
                    <Input
                      value={item.notes}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setItems((prev) =>
                          prev.map((row) =>
                            row.areaKey === item.areaKey
                              ? { ...row, notes: nextVal }
                              : row,
                          ),
                        );
                        setIsDirty(true);
                      }}
                      placeholder={t('itemNotesPlaceholder')}
                      className="h-9 text-xs print:hidden"
                    />
                  ) : item.notes ? (
                    <p className="flex-1 text-xs text-muted-foreground">
                      {item.notes}
                    </p>
                  ) : null}

                  {isDraft && item.notes ? (
                    <p className="hidden text-xs text-muted-foreground print:block">
                      {item.notes}
                    </p>
                  ) : null}

                  {isDraft && item.id ? (
                    <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-brand/50 hover:bg-muted/50 print:hidden">
                      {isItemUploading ? (
                        <Loader2 className="size-3.5 animate-spin text-brand" />
                      ) : (
                        <Camera className="size-3.5 text-brand" />
                      )}
                      <span>
                        {t('addPhotos')}
                        {item.photos.length > 0
                          ? ` (${item.photos.length})`
                          : ''}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingTarget !== null}
                        className="sr-only"
                        onChange={(e) => {
                          void handleUploadPhotos(e.target.files, item.id);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  ) : null}
                </div>

                {/* Item Photos Strip */}
                {item.photos.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {item.photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative size-16 overflow-hidden rounded-lg border border-border bg-muted/40"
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
                        {isDraft ? (
                          <button
                            type="button"
                            aria-label={tCommon('delete')}
                            onClick={() => void handleDeletePhoto(photo.id)}
                            className="absolute end-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-destructive print:hidden"
                          >
                            <X className="size-3" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Add Custom Item Row (DRAFT only) */}
          {isDraft ? (
            <>
              <Separator className="my-1 print:hidden" />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center print:hidden">
                <Input
                  value={newCustomLabel}
                  onChange={(e) => setNewCustomLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddCustomItem();
                    }
                  }}
                  placeholder={t('customItemPlaceholder')}
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  disabled={
                    !newCustomLabel.trim() || upsertItemsMutation.isPending
                  }
                  onClick={() => void handleAddCustomItem()}
                >
                  <Plus className="size-4" />
                  <span>{t('addCustomItem')}</span>
                </Button>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* Bottom Sticky Save Bar on Mobile when dirty */}
      {isDraft && isDirty ? (
        <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-brand/35 bg-card/95 px-4 py-3 shadow-lg backdrop-blur-md print:hidden">
          <span className="text-xs font-medium text-foreground">
            {t('unsavedChangesHint')}
          </span>
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={() => void handleSave()}
          >
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>{tCommon('save')}</span>
          </Button>
        </div>
      ) : null}

      <InspectionPhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />

      <ConfirmActionDialog
        open={finalizeOpen}
        onOpenChange={setFinalizeOpen}
        title={t('finalizeConfirmTitle')}
        description={t('finalizeConfirmDesc')}
        confirmLabel={t('finalizeAction')}
        loading={finalizeMutation.isPending || isSaving}
        onConfirm={() => void handleFinalize()}
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('deleteDraftConfirmTitle')}
        description={t('deleteDraftConfirmDesc')}
        confirmLabel={tCommon('delete')}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDeleteDraft()}
      />
    </div>
  );
}
