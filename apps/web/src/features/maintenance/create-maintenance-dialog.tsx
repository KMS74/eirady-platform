'use client';

import * as React from 'react';
import {
  CostBearer,
  MaintenanceCategory,
  MaintenancePriority,
  type CostBearer as CostBearerValue,
  type MaintenanceCategory as MaintenanceCategoryValue,
  type MaintenancePriority as MaintenancePriorityValue,
  type MaintenanceRequestDetailDto,
  type SupportedLocale,
} from '@eirady/shared';
import { Camera, Loader2, Wrench, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Textarea } from '@/components/ui/textarea';
import { useProperties } from '@/features/properties/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { useCreateMaintenance } from './hooks';
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_COST_BEARERS,
  MAINTENANCE_PRIORITIES,
} from './maintenance-badges';

const UNIT_NONE = '__BUILDING__';

export function CreateMaintenanceDialog({
  open,
  onOpenChange,
  defaultPropertyId = '',
  defaultUnitId = '',
  defaultLeaseId = '',
  sourceInspectionItemId,
  defaultTitle = '',
  defaultDescription = '',
  defaultCategory = MaintenanceCategory.OTHER,
  defaultPriority = MaintenancePriority.MEDIUM,
  defaultCostBearer = CostBearer.UNDECIDED,
  defaultEstimatedCost = '',
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPropertyId?: string;
  defaultUnitId?: string;
  defaultLeaseId?: string;
  sourceInspectionItemId?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultCategory?: MaintenanceCategoryValue;
  defaultPriority?: MaintenancePriorityValue;
  defaultCostBearer?: CostBearerValue;
  defaultEstimatedCost?: string;
  onCreated?: (ticket: MaintenanceRequestDetailDto) => void;
}) {
  const t = useTranslations('maintenance');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const createMutation = useCreateMaintenance();

  const [propertyId, setPropertyId] = React.useState(defaultPropertyId);
  const [unitId, setUnitId] = React.useState(defaultUnitId || UNIT_NONE);
  const [title, setTitle] = React.useState(defaultTitle);
  const [description, setDescription] = React.useState(defaultDescription);
  const [category, setCategory] =
    React.useState<MaintenanceCategoryValue>(defaultCategory);
  const [priority, setPriority] =
    React.useState<MaintenancePriorityValue>(defaultPriority);
  const [costBearer, setCostBearer] =
    React.useState<CostBearerValue>(defaultCostBearer);
  const [estimatedCost, setEstimatedCost] = React.useState(
    defaultEstimatedCost,
  );
  const [vendor, setVendor] = React.useState('');
  const [reportedAt, setReportedAt] = React.useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [markUnitMaintenance, setMarkUnitMaintenance] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);

  React.useEffect(() => {
    if (!open) return;
    setPropertyId(
      defaultPropertyId || propertiesQuery.data?.data[0]?.id || '',
    );
    setUnitId(defaultUnitId || UNIT_NONE);
    setTitle(defaultTitle);
    setDescription(defaultDescription);
    setCategory(defaultCategory);
    setPriority(defaultPriority);
    setCostBearer(defaultCostBearer);
    setEstimatedCost(defaultEstimatedCost);
    setVendor('');
    setReportedAt(new Date().toISOString().slice(0, 10));
    setMarkUnitMaintenance(false);
    setFiles([]);
  }, [
    open,
    defaultPropertyId,
    defaultUnitId,
    defaultTitle,
    defaultDescription,
    defaultCategory,
    defaultPriority,
    defaultCostBearer,
    defaultEstimatedCost,
    propertiesQuery.data,
  ]);

  const unitsQuery = useUnits({
    propertyId: propertyId || undefined,
    limit: 100,
  });

  const propertyItems = React.useMemo(
    () =>
      Object.fromEntries(
        (propertiesQuery.data?.data ?? []).map((p) => [p.id, p.name]),
      ),
    [propertiesQuery.data],
  );

  const unitItems = React.useMemo<Record<string, string>>(
    () => ({
      [UNIT_NONE]: t('buildingWideOption'),
      ...Object.fromEntries(
        (unitsQuery.data?.data ?? []).map((u) => [u.id, u.unitNumber]),
      ),
    }),
    [unitsQuery.data, t],
  );

  const categoryItems = React.useMemo(
    () =>
      Object.fromEntries(
        MAINTENANCE_CATEGORIES.map((c) => [c, t(`categories.${c}`)]),
      ),
    [t],
  );

  const priorityItems = React.useMemo(
    () =>
      Object.fromEntries(
        MAINTENANCE_PRIORITIES.map((p) => [p, t(`priorities.${p}`)]),
      ),
    [t],
  );

  const costBearerItems = React.useMemo(
    () =>
      Object.fromEntries(
        MAINTENANCE_COST_BEARERS.map((cb) => [cb, t(`costBearers.${cb}`)]),
      ),
    [t],
  );

  const selectedUnit = (unitsQuery.data?.data ?? []).find(
    (u) => u.id === unitId,
  );
  const canMarkUnitMaintenance =
    Boolean(selectedUnit) && selectedUnit?.occupancyStatus === 'VACANT';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || title.trim().length < 2) return;

    const parsedEstimate = estimatedCost.trim()
      ? Number(estimatedCost.trim())
      : null;

    try {
      const created = await createMutation.mutateAsync({
        propertyId,
        unitId: unitId && unitId !== UNIT_NONE ? unitId : null,
        leaseId: defaultLeaseId || undefined,
        sourceInspectionItemId: sourceInspectionItemId || undefined,
        title: title.trim(),
        description: description.trim() || null,
        category,
        priority,
        costBearer,
        estimatedCost:
          parsedEstimate !== null && Number.isFinite(parsedEstimate)
            ? parsedEstimate
            : null,
        vendor: vendor.trim() || null,
        reportedAt: reportedAt || undefined,
        markUnitMaintenance: canMarkUnitMaintenance
          ? markUnitMaintenance
          : false,
        files,
      });
      toast.success(t('createdToast'));
      onOpenChange(false);
      onCreated?.(created);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col overflow-hidden sm:max-w-xl">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Wrench className="size-4 text-brand" />
            <span>{t('createDialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>
            {sourceInspectionItemId
              ? t('createFromInspectionHint')
              : t('createDialogDesc')}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-0.5 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="maint-title">{t('titleLabel')}</Label>
            <Input
              id="maint-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('titlePlaceholder')}
              maxLength={160}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('propertyLabel')}</Label>
              <Select
                items={propertyItems}
                value={propertyId}
                disabled={Boolean(defaultPropertyId)}
                onValueChange={(val) => {
                  if (val) {
                    setPropertyId(val);
                    setUnitId(UNIT_NONE);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('selectProperty')} />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(propertyItems).map(([id, name]) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('unitLabel')}</Label>
              <Select
                items={unitItems}
                value={unitItems[unitId] ? unitId : UNIT_NONE}
                disabled={Boolean(defaultUnitId) || !propertyId}
                onValueChange={(val) => {
                  setUnitId(val ?? UNIT_NONE);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('buildingWideOption')} />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(unitItems).map(([id, label]) => (
                    <SelectItem key={id} value={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>{t('categoryLabel')}</Label>
              <Select
                items={categoryItems}
                value={category}
                onValueChange={(val) => {
                  if (val) setCategory(val as MaintenanceCategoryValue);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {t(`categories.${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('priorityLabel')}</Label>
              <Select
                items={priorityItems}
                value={priority}
                onValueChange={(val) => {
                  if (val) setPriority(val as MaintenancePriorityValue);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {t(`priorities.${p}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('costBearerLabel')}</Label>
              <Select
                items={costBearerItems}
                value={costBearer}
                onValueChange={(val) => {
                  if (val) setCostBearer(val as CostBearerValue);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_COST_BEARERS.map((cb) => (
                    <SelectItem key={cb} value={cb}>
                      {t(`costBearers.${cb}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="maint-estimate">{t('estimatedCostLabel')}</Label>
              <InputGroup>
                <InputGroupInput
                  id="maint-estimate"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  placeholder="0.00"
                  className="tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="maint-vendor">{t('vendorLabel')}</Label>
              <Input
                id="maint-vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder={t('vendorPlaceholder')}
                maxLength={160}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t('reportedAtLabel')}</Label>
              <DatePicker value={reportedAt} onChange={setReportedAt} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maint-desc">{t('descriptionLabel')}</Label>
            <Textarea
              id="maint-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('descriptionPlaceholder')}
              maxLength={3000}
            />
          </div>

          {canMarkUnitMaintenance ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/75 bg-muted/30 px-3 py-2.5 text-xs text-foreground">
              <input
                type="checkbox"
                checked={markUnitMaintenance}
                onChange={(e) => setMarkUnitMaintenance(e.target.checked)}
                className="size-4 rounded border-input accent-brand"
              />
              <span>{t('markUnitMaintenanceCheckbox')}</span>
            </label>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{t('photosLabel')}</Label>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50">
                <Camera className="size-3.5 text-brand" />
                <span>{t('addPhotos')}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files ?? []);
                    if (selected.length > 0) {
                      setFiles((prev) => [...prev, ...selected].slice(0, 10));
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {files.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {files.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2 py-1 text-xs"
                  >
                    <span className="max-w-[160px] truncate">{file.name}</span>
                    <button
                      type="button"
                      aria-label={tCommon('delete')}
                      onClick={() =>
                        setFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={
                !propertyId || title.trim().length < 2 || createMutation.isPending
              }
            >
              {createMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Wrench className="size-4" />
              )}
              <span>{t('createSubmitCta')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
