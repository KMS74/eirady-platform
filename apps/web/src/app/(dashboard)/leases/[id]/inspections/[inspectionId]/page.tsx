'use client';

import * as React from 'react';
import {
  DEFAULT_INSPECTION_ITEMS,
  FURNISHED_INSPECTION_PRESETS,
  getInspectionItemLabel,
  getInspectionRoomLabel,
  INSPECTION_ROOM_PRESETS,
  InspectionStatus,
  InspectionType,
  ItemCondition,
  type FurnishedInspectionPreset,
  type InspectionPhotoDto,
  type ItemCondition as ItemConditionValue,
  type SupportedLocale,
} from '@eirady/shared';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FilePlus2,
  Gauge,
  History,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import {
  AddInspectionAddendumDialog,
  PrintableSignatureBlock,
  ReopenInspectionDialog,
} from '@/features/inspections/inspection-audit-dialogs';
import { ShareInspectionDialog } from '@/features/inspections/share-inspection-dialog';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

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
  quantity: string;
  room: string;
  estimatedRepairCost: string;
  sortOrder: number;
  photos: InspectionPhotoDto[];
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseNullablePositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.min(999, parsed) : null;
}

const ROOM_NONE_VALUE = '__NONE__';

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
  const isMoveOut = inspection?.type === InspectionType.MOVE_OUT;
  const tApp = useTranslations('app');

  const [inspectedAt, setInspectedAt] = React.useState('');
  const [electricityMeter, setElectricityMeter] = React.useState('');
  const [waterMeter, setWaterMeter] = React.useState('');
  const [gasMeter, setGasMeter] = React.useState('');
  const [electricityCardBalance, setElectricityCardBalance] =
    React.useState('');
  const [waterCardBalance, setWaterCardBalance] = React.useState('');
  const [gasCardBalance, setGasCardBalance] = React.useState('');
  const [electricityCardHandedOver, setElectricityCardHandedOver] =
    React.useState(false);
  const [waterCardHandedOver, setWaterCardHandedOver] = React.useState(false);
  const [gasCardHandedOver, setGasCardHandedOver] = React.useState(false);
  const [prepaidOpen, setPrepaidOpen] = React.useState(false);
  const [keysCount, setKeysCount] = React.useState('');
  const [generalNotes, setGeneralNotes] = React.useState('');
  const [items, setItems] = React.useState<EditableItemDraft[]>([]);
  const [isDirty, setIsDirty] = React.useState(false);

  const [newCustomLabel, setNewCustomLabel] = React.useState('');
  const [editingAreaKey, setEditingAreaKey] = React.useState<string | null>(
    null,
  );
  const [uploadingTarget, setUploadingTarget] = React.useState<string | null>(
    null,
  );
  const [lightboxPhoto, setLightboxPhoto] =
    React.useState<InspectionPhotoDto | null>(null);
  const [finalizeOpen, setFinalizeOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [reopenOpen, setReopenOpen] = React.useState(false);
  const [addendumOpen, setAddendumOpen] = React.useState(false);
  const [shareOpen, setShareOpen] = React.useState(false);

  const hydratedSignatureRef = React.useRef<string | null>(null);
  const isSavingRef = React.useRef(false);

  const toDraftItems = React.useCallback(
    (sourceItems: NonNullable<typeof inspection>['items']): EditableItemDraft[] =>
      sourceItems.map((item) => ({
        id: item.id,
        areaKey: item.areaKey,
        label: item.label,
        condition: item.condition,
        notes: item.notes ?? '',
        quantity: item.quantity !== null ? String(item.quantity) : '',
        room: item.room ?? '',
        estimatedRepairCost: item.estimatedRepairCost ?? '',
        sortOrder: item.sortOrder,
        photos: item.photos,
      })),
    [],
  );

  const toUpsertPayload = React.useCallback(
    (drafts: EditableItemDraft[]) =>
      drafts.map((item, idx) => ({
        areaKey: item.areaKey,
        label: item.label.trim() || item.areaKey,
        condition: item.condition,
        notes: item.notes.trim() || null,
        quantity: parseNullablePositiveInt(item.quantity),
        room: item.room.trim() || null,
        estimatedRepairCost: parseNullableNumber(item.estimatedRepairCost),
        sortOrder: idx,
      })),
    [],
  );

  React.useEffect(() => {
    if (!inspection || isSavingRef.current) return;
    const signature = `${inspection.id}:${inspection.updatedAt}:${inspection.status}:${inspection.revisionNumber}:${inspection.items.length}:${inspection.photosCount}:${inspection.addendumsCount}`;
    if (hydratedSignatureRef.current === signature) return;

    // If user is mid-edit and only photos changed, merge fresh photos without wiping unsaved text
    if (hydratedSignatureRef.current && isDirty && isDraft) {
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
    setElectricityCardBalance(inspection.electricityCardBalance ?? '');
    setWaterCardBalance(inspection.waterCardBalance ?? '');
    setGasCardBalance(inspection.gasCardBalance ?? '');
    setElectricityCardHandedOver(Boolean(inspection.electricityCardHandedOver));
    setWaterCardHandedOver(Boolean(inspection.waterCardHandedOver));
    setGasCardHandedOver(Boolean(inspection.gasCardHandedOver));
    const hasAnyPrepaid = Boolean(
      inspection.electricityCardBalance !== null ||
        inspection.waterCardBalance !== null ||
        inspection.gasCardBalance !== null ||
        inspection.electricityCardHandedOver ||
        inspection.waterCardHandedOver ||
        inspection.gasCardHandedOver,
    );
    if (hasAnyPrepaid) setPrepaidOpen(true);
    setKeysCount(
      inspection.keysCount !== null ? String(inspection.keysCount) : '',
    );
    setGeneralNotes(inspection.generalNotes ?? '');
    setItems(toDraftItems(inspection.items));
    setIsDirty(false);
    setEditingAreaKey(null);
    hydratedSignatureRef.current = signature;
  }, [inspection, isDirty, isDraft, toDraftItems]);

  const handleSave = async (): Promise<boolean> => {
    if (!inspection || !isDraft) return true;
    const itemsSnapshot = toUpsertPayload(items);
    isSavingRef.current = true;
    try {
      await Promise.all([
        updateMutation.mutateAsync({
          inspectionId: inspection.id,
          payload: {
            inspectedAt: inspectedAt || undefined,
            electricityMeter: parseNullableNumber(electricityMeter),
            waterMeter: parseNullableNumber(waterMeter),
            gasMeter: parseNullableNumber(gasMeter),
            electricityCardBalance: parseNullableNumber(electricityCardBalance),
            waterCardBalance: parseNullableNumber(waterCardBalance),
            gasCardBalance: parseNullableNumber(gasCardBalance),
            electricityCardHandedOver:
              electricityCardHandedOver || electricityCardBalance.trim()
                ? electricityCardHandedOver
                : null,
            waterCardHandedOver:
              waterCardHandedOver || waterCardBalance.trim()
                ? waterCardHandedOver
                : null,
            gasCardHandedOver:
              gasCardHandedOver || gasCardBalance.trim()
                ? gasCardHandedOver
                : null,
            keysCount: keysCount.trim()
              ? Math.max(0, Math.min(100, Number.parseInt(keysCount, 10) || 0))
              : null,
            generalNotes: generalNotes.trim() || null,
          },
        }),
        upsertItemsMutation.mutateAsync({
          inspectionId: inspection.id,
          items: itemsSnapshot,
        }),
      ]);
      setIsDirty(false);
      setEditingAreaKey(null);
      toast.success(t('savedToast'));
      return true;
    } catch (error) {
      toast.error(localizeApiError(error, locale));
      return false;
    } finally {
      isSavingRef.current = false;
    }
  };

  const persistNewItem = async (draftItem: EditableItemDraft) => {
    if (!inspection || !isDraft) return;
    const nextItems: EditableItemDraft[] = [...items, draftItem];
    setItems(nextItems);
    try {
      const updated = await upsertItemsMutation.mutateAsync({
        inspectionId: inspection.id,
        items: toUpsertPayload(nextItems),
      });
      setItems(toDraftItems(updated.items));
      toast.success(t('customItemAdded'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleAddCustomItem = async () => {
    const label = newCustomLabel.trim();
    if (!label || !inspection || !isDraft) return;
    const slug = `CUSTOM_${Date.now().toString(36).toUpperCase()}`;
    setNewCustomLabel('');
    await persistNewItem({
      areaKey: slug,
      label,
      condition: ItemCondition.GOOD,
      notes: '',
      quantity: '',
      room: '',
      estimatedRepairCost: '',
      sortOrder: items.length,
      photos: [],
    });
  };

  const handleAddFurnishedPreset = async (preset: FurnishedInspectionPreset) => {
    if (!inspection || !isDraft) return;
    const areaKey = `CUSTOM_${preset.key}`;
    if (items.some((i) => i.areaKey === areaKey)) return;
    await persistNewItem({
      areaKey,
      label: locale === 'ar' ? preset.labelAr : preset.labelEn,
      condition: ItemCondition.GOOD,
      notes: '',
      quantity: String(preset.defaultQuantity),
      room: locale === 'ar' ? preset.roomAr : preset.roomEn,
      estimatedRepairCost: '',
      sortOrder: items.length,
      photos: [],
    });
  };

  const handleRestoreDefaultItem = async (areaKey: string) => {
    const template = DEFAULT_INSPECTION_ITEMS.find((d) => d.areaKey === areaKey);
    if (!template || !inspection || !isDraft) return;
    if (items.some((i) => i.areaKey === areaKey)) return;
    await persistNewItem({
      areaKey: template.areaKey,
      label: locale === 'ar' ? template.labelAr : template.labelEn,
      condition: ItemCondition.GOOD,
      notes: '',
      quantity: '',
      room: '',
      estimatedRepairCost: '',
      sortOrder: items.length,
      photos: [],
    });
  };

  const handleRemoveItem = (areaKey: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.areaKey !== areaKey));
    if (editingAreaKey === areaKey) setEditingAreaKey(null);
    setIsDirty(true);
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const current = next[index];
      const swapWith = next[targetIndex];
      if (!current || !swapWith) return prev;
      next[index] = swapWith;
      next[targetIndex] = current;
      return next;
    });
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

              {inspection.originalFinalizedAt === null ? (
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
              ) : null}
            </>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                onClick={() => setShareOpen(true)}
              >
                <Share2 className="size-4" />
                <span>{t('shareAction')}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!inspection.canReopen}
                title={
                  !inspection.canReopen
                    ? inspection.tenantSignedAt
                      ? t('reopenBlockedByTenantSign')
                      : t('reopenBlockedByDeduction')
                    : undefined
                }
                onClick={() => setReopenOpen(true)}
              >
                <RotateCcw className="size-4" />
                <span>{t('reopenAction')}</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tenant Digital Sign-Off Banner */}
      {inspection.tenantSignedAt ? (
        <div className="flex flex-col gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-900 sm:flex-row sm:items-center sm:justify-between dark:text-emerald-200">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {t('tenantSignedBannerTitle', {
                  name: inspection.tenantSignerName ?? inspection.tenantName,
                })}
              </p>
              <p className="opacity-90">
                {t('tenantSignedDateLabel', {
                  date: formatCairoDate(
                    inspection.tenantSignedAt.slice(0, 10),
                    locale,
                  ),
                })}
              </p>
              {inspection.tenantSignoffComment ? (
                <p className="pt-0.5 italic">
                  “{inspection.tenantSignoffComment}”
                </p>
              ) : null}
            </div>
          </div>
          {inspection.tenantSignatureUrl ? (
            <div className="w-40 shrink-0 overflow-hidden rounded-lg border border-emerald-500/30 bg-white p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inspection.tenantSignatureUrl}
                alt={inspection.tenantSignerName ?? inspection.tenantName}
                className="h-12 w-full object-contain"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Revision / Amendment Audit Stamp */}
      {inspection.revisionNumber > 1 && inspection.lastReopenReason ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <History className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {t('revisionBannerTitle', {
                revision: inspection.revisionNumber,
              })}
            </p>
            <p className="opacity-90">
              {t('revisionBannerDesc', {
                originalDate: inspection.originalFinalizedAt
                  ? formatCairoDate(
                      inspection.originalFinalizedAt.slice(0, 10),
                      locale,
                    )
                  : formatCairoDate(inspection.inspectedAt, locale),
                reason: inspection.lastReopenReason,
              })}
            </p>
          </div>
        </div>
      ) : null}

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

          {/* Collapsible Prepaid Utility Cards (Optional — common in modern Egyptian compounds) */}
          {isDraft ||
          electricityCardBalance ||
          waterCardBalance ||
          gasCardBalance ||
          electricityCardHandedOver ||
          waterCardHandedOver ||
          gasCardHandedOver ? (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
              <button
                type="button"
                onClick={() => setPrepaidOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-foreground"
              >
                <span className="flex items-center gap-1.5">
                  <CreditCard className="size-3.5 text-brand" />
                  <span>{t('prepaidCardsToggle')}</span>
                </span>
                {prepaidOpen ? (
                  <ChevronUp className="size-4 text-muted-foreground print:hidden" />
                ) : (
                  <ChevronDown className="size-4 text-muted-foreground print:hidden" />
                )}
              </button>

              {prepaidOpen ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      id: 'prepaid-electricity',
                      label: t('electricityCardBalance'),
                      balance: electricityCardBalance,
                      setBalance: setElectricityCardBalance,
                      handed: electricityCardHandedOver,
                      setHanded: setElectricityCardHandedOver,
                    },
                    {
                      id: 'prepaid-water',
                      label: t('waterCardBalance'),
                      balance: waterCardBalance,
                      setBalance: setWaterCardBalance,
                      handed: waterCardHandedOver,
                      setHanded: setWaterCardHandedOver,
                    },
                    {
                      id: 'prepaid-gas',
                      label: t('gasCardBalance'),
                      balance: gasCardBalance,
                      setBalance: setGasCardBalance,
                      handed: gasCardHandedOver,
                      setHanded: setGasCardHandedOver,
                    },
                  ].map((card) => (
                    <div
                      key={card.id}
                      className="flex flex-col gap-2 rounded-lg border border-border/60 bg-card/80 p-2.5"
                    >
                      <Label htmlFor={card.id} className="text-[11px]">
                        {card.label}
                      </Label>
                      <InputGroup className="h-8">
                        <InputGroupInput
                          id={card.id}
                          type="number"
                          step="0.01"
                          min="0"
                          dir="ltr"
                          disabled={!isDraft}
                          value={card.balance}
                          onChange={(e) => {
                            card.setBalance(e.target.value);
                            setIsDirty(true);
                          }}
                          placeholder="0.00"
                          className="h-8 text-xs tabular-nums rtl:text-right"
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupText className="text-[11px]">
                            {tApp('currencyCode')}
                          </InputGroupText>
                        </InputGroupAddon>
                      </InputGroup>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                        <input
                          type="checkbox"
                          disabled={!isDraft}
                          checked={card.handed}
                          onChange={(e) => {
                            card.setHanded(e.target.checked);
                            setIsDirty(true);
                          }}
                          className="size-3.5 rounded border-input accent-brand"
                        />
                        <span>{t('cardHandedOver')}</span>
                      </label>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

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
      {(() => {
        const presentKeys = new Set(items.map((i) => i.areaKey));
        const removedDefaults = DEFAULT_INSPECTION_ITEMS.filter(
          (d) => !presentKeys.has(d.areaKey),
        );
        const availablePresets = FURNISHED_INSPECTION_PRESETS.filter(
          (p) => !presentKeys.has(`CUSTOM_${p.key}`),
        );
        const liveRepairTotal = items.reduce((sum, item) => {
          const val = parseNullableNumber(item.estimatedRepairCost);
          return val !== null ? sum + val : sum;
        }, 0);
        const roomSelectItems: Record<string, string> = {
          [ROOM_NONE_VALUE]: t('roomNone'),
          ...Object.fromEntries(
            INSPECTION_ROOM_PRESETS.map((r) => [
              locale === 'ar' ? r.labelAr : r.labelEn,
              locale === 'ar' ? r.labelAr : r.labelEn,
            ]),
          ),
        };

        return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">{t('checklistTitle')}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {t('checklistSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {liveRepairTotal > 0 ? (
                <Badge
                  variant="neutral"
                  className="border-amber-500/35 bg-amber-500/10 text-xs font-semibold text-amber-800 tabular-nums dark:text-amber-200"
                >
                  {t('estimatedRepairTotalBadge', {
                    amount: formatEgp(liveRepairTotal.toFixed(2), locale),
                  })}
                </Badge>
              ) : null}
              <span className="text-xs text-muted-foreground tabular-nums">
                {t('itemsCountLabel', { count: items.length })}
              </span>
            </div>
          </div>

          {isDraft && removedDefaults.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 print:hidden">
              <span className="text-[11px] font-medium text-muted-foreground">
                {t('restoreDefaultsLabel')}:
              </span>
              {removedDefaults.map((def) => (
                <button
                  key={def.areaKey}
                  type="button"
                  disabled={upsertItemsMutation.isPending}
                  onClick={() => void handleRestoreDefaultItem(def.areaKey)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-brand/40 bg-brand-subtle/30 px-2.5 py-0.5 text-[11px] font-medium text-brand transition-colors hover:bg-brand-subtle/60"
                >
                  <Plus className="size-3" />
                  <span>{locale === 'ar' ? def.labelAr : def.labelEn}</span>
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {items.map((item, idx) => {
            const displayLabel = getInspectionItemLabel(
              item.areaKey,
              item.label,
              locale,
            );
            const roomLabel = getInspectionRoomLabel(item.room, locale);
            const isEditingTitle = isDraft && editingAreaKey === item.areaKey;
            const isItemUploading =
              Boolean(item.id) && uploadingTarget === item.id;
            const showRepairCostInput =
              isDraft &&
              isMoveOut &&
              (item.condition === ItemCondition.DAMAGED ||
                item.condition === ItemCondition.MISSING ||
                item.condition === ItemCondition.FAIR ||
                item.estimatedRepairCost.trim().length > 0);
            const normalizedRoomValue = item.room.trim()
              ? roomSelectItems[item.room.trim()]
                ? item.room.trim()
                : (getInspectionRoomLabel(item.room, locale) ?? ROOM_NONE_VALUE)
              : ROOM_NONE_VALUE;

            return (
              <div
                key={item.areaKey}
                className="flex flex-col gap-3 rounded-xl border border-border/75 bg-card/70 p-3.5 print:break-inside-avoid"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {idx + 1}
                    </span>
                    {isEditingTitle ? (
                      <div className="flex min-w-[180px] flex-1 items-center gap-1 print:hidden">
                        <Input
                          value={item.label}
                          autoFocus
                          maxLength={120}
                          onChange={(e) => {
                            const nextLabel = e.target.value;
                            setItems((prev) =>
                              prev.map((row) =>
                                row.areaKey === item.areaKey
                                  ? { ...row, label: nextLabel }
                                  : row,
                              ),
                            );
                            setIsDirty(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                              e.preventDefault();
                              setEditingAreaKey(null);
                            }
                          }}
                          onBlur={() => setEditingAreaKey(null)}
                          className="h-7 text-xs font-semibold"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 shrink-0 text-brand"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setEditingAreaKey(null)}
                        >
                          <Check className="size-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <span className="text-sm font-semibold text-foreground">
                        {displayLabel}
                      </span>
                    )}

                    {!isDraft && roomLabel ? (
                      <Badge variant="neutral" className="text-[11px]">
                        {roomLabel}
                      </Badge>
                    ) : null}
                    {!isDraft && item.quantity ? (
                      <Badge
                        variant="neutral"
                        className="text-[11px] tabular-nums"
                      >
                        {t('quantityShort', { count: item.quantity })}
                      </Badge>
                    ) : null}
                    {!isDraft &&
                    item.estimatedRepairCost &&
                    Number(item.estimatedRepairCost) > 0 ? (
                      <Badge
                        variant="neutral"
                        className="border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 tabular-nums dark:text-amber-200"
                      >
                        {formatEgp(item.estimatedRepairCost, locale)}
                      </Badge>
                    ) : null}

                    {isDraft ? (
                      <div className="flex items-center gap-0.5 print:hidden">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-6 text-muted-foreground hover:text-foreground"
                          aria-label={t('renameItem')}
                          title={t('renameItem')}
                          onClick={() => {
                            setItems((prev) =>
                              prev.map((row) =>
                                row.areaKey === item.areaKey
                                  ? { ...row, label: displayLabel }
                                  : row,
                              ),
                            );
                            setEditingAreaKey(item.areaKey);
                          }}
                        >
                          <Pencil className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-6 text-muted-foreground hover:text-foreground"
                          disabled={idx === 0}
                          aria-label={t('moveItemUp')}
                          title={t('moveItemUp')}
                          onClick={() => handleMoveItem(idx, -1)}
                        >
                          <ArrowUp className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-6 text-muted-foreground hover:text-foreground"
                          disabled={idx === items.length - 1}
                          aria-label={t('moveItemDown')}
                          title={t('moveItemDown')}
                          onClick={() => handleMoveItem(idx, 1)}
                        >
                          <ArrowDown className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-6 text-muted-foreground hover:text-destructive"
                          disabled={items.length <= 1}
                          aria-label={t('deleteItem')}
                          title={t('deleteItem')}
                          onClick={() => handleRemoveItem(item.areaKey)}
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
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

                {/* Draft metadata row: Room, Quantity, Estimated Repair Cost (Move-Out) */}
                {isDraft ? (
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <div className="w-36">
                      <Select
                        items={roomSelectItems}
                        value={
                          roomSelectItems[normalizedRoomValue]
                            ? normalizedRoomValue
                            : ROOM_NONE_VALUE
                        }
                        onValueChange={(val) => {
                          setItems((prev) =>
                            prev.map((row) =>
                              row.areaKey === item.areaKey
                                ? {
                                    ...row,
                                    room:
                                      !val || val === ROOM_NONE_VALUE
                                        ? ''
                                        : val,
                                  }
                                : row,
                            ),
                          );
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder={t('roomLabel')} />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(roomSelectItems).map(([k, v]) => (
                            <SelectItem key={k} value={k}>
                              {v}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <InputGroup className="h-8 w-28">
                      <InputGroupAddon align="inline-start">
                        <InputGroupText className="text-[11px]">
                          {t('quantityLabel')}
                        </InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        type="number"
                        min="1"
                        max="999"
                        dir="ltr"
                        aria-label={`${displayLabel} ${t('quantityLabel')}`}
                        value={item.quantity}
                        onChange={(e) => {
                          const nextQty = e.target.value;
                          setItems((prev) =>
                            prev.map((row) =>
                              row.areaKey === item.areaKey
                                ? { ...row, quantity: nextQty }
                                : row,
                            ),
                          );
                          setIsDirty(true);
                        }}
                        placeholder="—"
                        className="h-8 text-xs tabular-nums"
                      />
                    </InputGroup>

                    {showRepairCostInput ? (
                      <InputGroup className="h-8 w-44">
                        <InputGroupInput
                          type="number"
                          step="0.01"
                          min="0"
                          dir="ltr"
                          aria-label={`${displayLabel} ${t('repairCostPlaceholder')}`}
                          value={item.estimatedRepairCost}
                          onChange={(e) => {
                            const nextCost = e.target.value;
                            setItems((prev) =>
                              prev.map((row) =>
                                row.areaKey === item.areaKey
                                  ? { ...row, estimatedRepairCost: nextCost }
                                  : row,
                              ),
                            );
                            setIsDirty(true);
                          }}
                          placeholder={t('repairCostPlaceholder')}
                          className="h-8 text-xs tabular-nums rtl:text-right"
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupText className="text-[11px]">
                            {tApp('currencyCode')}
                          </InputGroupText>
                        </InputGroupAddon>
                      </InputGroup>
                    ) : null}
                  </div>
                ) : null}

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

          {/* Add Custom Item + Furnished Presets (DRAFT only) */}
          {isDraft ? (
            <>
              <Separator className="my-1 print:hidden" />
              {availablePresets.length > 0 ? (
                <div className="flex flex-col gap-1.5 print:hidden">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {t('quickAddPresetsLabel')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availablePresets.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        disabled={upsertItemsMutation.isPending}
                        onClick={() => void handleAddFurnishedPreset(preset)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand/50 hover:bg-brand-subtle/40 hover:text-brand"
                      >
                        <Plus className="size-3 text-brand" />
                        <span>
                          {locale === 'ar' ? preset.labelAr : preset.labelEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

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
        );
      })()}

      {/* Card 3: Post-Finalization Addendums */}
      {!isDraft || inspection.addendums.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FilePlus2 className="size-4 text-brand" />
                  <span>{t('addendumsTitle')}</span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {t('addendumsSubtitle')}
                </p>
              </div>
              {!isDraft ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="print:hidden"
                  onClick={() => setAddendumOpen(true)}
                >
                  <FilePlus2 className="size-4" />
                  <span>{t('addAddendumCta')}</span>
                </Button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {inspection.addendums.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t('addendumsEmpty')}
              </p>
            ) : (
              inspection.addendums.map((addendum, idx) => (
                <div
                  key={addendum.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/75 bg-muted/25 p-3.5 print:break-inside-avoid"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      #{idx + 1}
                    </span>
                    <span className="tabular-nums">
                      {formatCairoDate(addendum.createdAt.slice(0, 10), locale)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                    {addendum.note}
                  </p>
                  {addendum.photos.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {addendum.photos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="size-16 overflow-hidden rounded-lg border border-border bg-muted/40"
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
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      <PrintableSignatureBlock
        tenantName={inspection.tenantName}
        tenantSignatureUrl={inspection.tenantSignatureUrl}
        tenantSignerName={inspection.tenantSignerName}
        tenantSignedAt={inspection.tenantSignedAt}
      />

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

      <ReopenInspectionDialog
        open={reopenOpen}
        onOpenChange={setReopenOpen}
        inspectionId={inspection.id}
      />

      <AddInspectionAddendumDialog
        open={addendumOpen}
        onOpenChange={setAddendumOpen}
        inspectionId={inspection.id}
      />

      <ShareInspectionDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        inspection={inspection}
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
