'use client';

import * as React from 'react';
import type { PropertyDto, SupportedLocale, UnitDto } from '@pms/shared';
import {
  AlertCircle,
  Building2,
  Copy,
  DoorOpen,
  Layers,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatFloorLabel } from '@/lib/utils';
import { FloorQuickPresets } from './floor-display';
import { useDuplicateUnit } from './hooks';
import { generateNextUnitNumbers } from './unit-number-generator';

const MAX_COPIES = 50;
const QUICK_COPY_PRESETS = [1, 2, 3, 5, 10] as const;

export function DuplicateUnitDialog({
  open,
  onOpenChange,
  sourceUnit,
  properties,
  lockProperty = false,
  existingUnitNumbers,
  onDuplicated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceUnit: UnitDto | null;
  properties: readonly PropertyDto[];
  lockProperty?: boolean;
  existingUnitNumbers?: readonly string[];
  onDuplicated?: (created: UnitDto[]) => void;
}) {
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const duplicateMutation = useDuplicateUnit();

  const [targetPropertyId, setTargetPropertyId] = React.useState('');
  const [floor, setFloor] = React.useState('');
  const [copiesCount, setCopiesCount] = React.useState(1);
  const [unitNumbers, setUnitNumbers] = React.useState<string[]>([]);

  const takenSet = React.useMemo(() => {
    const set = new Set<string>();
    if (
      sourceUnit &&
      targetPropertyId === sourceUnit.propertyId &&
      existingUnitNumbers
    ) {
      for (const num of existingUnitNumbers) {
        set.add(num.trim());
      }
    }
    if (sourceUnit && targetPropertyId === sourceUnit.propertyId) {
      set.add(sourceUnit.unitNumber.trim());
    }
    return set;
  }, [sourceUnit, targetPropertyId, existingUnitNumbers]);

  React.useEffect(() => {
    if (open && sourceUnit) {
      const initialPropertyId = sourceUnit.propertyId;
      const initialTaken = new Set<string>(
        (existingUnitNumbers ?? []).map((n) => n.trim()),
      );
      initialTaken.add(sourceUnit.unitNumber.trim());

      setTargetPropertyId(initialPropertyId);
      setFloor(sourceUnit.floor ?? '');
      setCopiesCount(1);
      setUnitNumbers(
        generateNextUnitNumbers(sourceUnit.unitNumber, 1, initialTaken),
      );
    }
  }, [open, sourceUnit, existingUnitNumbers]);

  const handleCountChange = (nextRaw: number) => {
    if (!sourceUnit) return;
    const clamped = Math.max(1, Math.min(MAX_COPIES, Math.floor(nextRaw) || 1));
    setCopiesCount(clamped);

    setUnitNumbers((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);

      const used = new Set<string>(takenSet);
      for (const existing of prev) {
        if (existing.trim()) {
          used.add(existing.trim());
        }
      }
      const lastNonEmpty =
        [...prev].reverse().find((n) => n.trim().length > 0) ??
        sourceUnit.unitNumber;
      const additions = generateNextUnitNumbers(
        lastNonEmpty,
        clamped - prev.length,
        used,
      );
      return [...prev, ...additions];
    });
  };

  const handleRemoveIndex = (index: number) => {
    setUnitNumbers((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      setCopiesCount(next.length);
      return next;
    });
  };

  const handleRegenerate = () => {
    if (!sourceUnit) return;
    setUnitNumbers(
      generateNextUnitNumbers(sourceUnit.unitNumber, copiesCount, takenSet),
    );
  };

  const handleUnitNumberChange = (index: number, value: string) => {
    setUnitNumbers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const validation = React.useMemo(() => {
    const counts = new Map<string, number>();
    let hasEmpty = false;
    const existingConflicts = new Set<string>();

    for (const raw of unitNumbers) {
      const trimmed = raw.trim();
      if (!trimmed) {
        hasEmpty = true;
        continue;
      }
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
      if (takenSet.has(trimmed)) {
        existingConflicts.add(trimmed);
      }
    }

    const duplicateValues = new Set<string>();
    for (const [val, cnt] of counts.entries()) {
      if (cnt > 1) {
        duplicateValues.add(val);
      }
    }

    return {
      hasEmpty,
      duplicateValues,
      existingConflicts,
      isValid:
        !hasEmpty &&
        duplicateValues.size === 0 &&
        existingConflicts.size === 0 &&
        unitNumbers.length > 0,
    };
  }, [unitNumbers, takenSet]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceUnit) return;

    if (validation.hasEmpty) {
      toast.error(tUnits('duplicate.emptyUnitNumberError'));
      return;
    }
    if (validation.duplicateValues.size > 0) {
      toast.error(tUnits('duplicate.duplicateInBatchError'));
      return;
    }
    if (validation.existingConflicts.size > 0) {
      toast.error(tUnits('duplicate.alreadyExistsError'));
      return;
    }

    const trimmedFloor = floor.trim();
    const sourceFloor = (sourceUnit.floor ?? '').trim();
    const floorChanged = trimmedFloor !== sourceFloor;

    try {
      const result = await duplicateMutation.mutateAsync({
        id: sourceUnit.id,
        payload: {
          unitNumbers: unitNumbers.map((n) => n.trim()),
          ...(targetPropertyId && targetPropertyId !== sourceUnit.propertyId
            ? { propertyId: targetPropertyId }
            : {}),
          ...(floorChanged
            ? { floor: trimmedFloor.length > 0 ? trimmedFloor : null }
            : {}),
        },
      });

      toast.success(tUnits('duplicate.successToast', { count: result.count }));
      onDuplicated?.(result.data);
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (!sourceUnit) {
    return null;
  }

  const selectedProperty =
    properties.find((p) => p.id === targetPropertyId) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Glass Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-5 py-3.5 pe-12 text-start backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand-subtle text-brand">
              <Copy className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-0.5 text-start">
              <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                {tUnits('duplicate.title', {
                  unitNumber: sourceUnit.unitNumber,
                })}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {tUnits('duplicate.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Single Scrollable Body */}
          <div className="dialog-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            {/* Compact Inherited Properties Strip */}
            <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="me-1 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-brand" />
                    {tUnits('duplicate.sharedPropertiesLabel')}:
                  </span>
                  <Badge variant="neutral" className="text-[11px]">
                    {tUnits(`types.${sourceUnit.unitType}`)}
                  </Badge>
                  <Badge variant="neutral" className="text-[11px]">
                    {tUnits(`adminStatuses.${sourceUnit.administrativeStatus}`)}
                  </Badge>
                  {sourceUnit.areaSqm ? (
                    <Badge
                      variant="neutral"
                      className="text-[11px] tabular-nums"
                    >
                      {sourceUnit.areaSqm} m²
                    </Badge>
                  ) : null}
                </div>
                <Badge variant="warning" className="text-[11px]">
                  <DoorOpen className="h-3 w-3" />
                  <span>{tUnits('occupancyStatuses.VACANT')}</span>
                </Badge>
              </div>

              {sourceUnit.notes ? (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {tCommon('notes')}:
                  </span>{' '}
                  {sourceUnit.notes}
                </p>
              ) : null}
            </div>

            {/* Section 1: Destination & Floor */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 text-brand" />
                <h3>{tUnits('duplicate.sectionDestination')}</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dup-property" className="text-xs">
                    {tUnits('duplicate.targetProperty')}
                  </Label>
                  <Select
                    dir={dir}
                    disabled={lockProperty || properties.length <= 1}
                    value={targetPropertyId || undefined}
                    onValueChange={setTargetPropertyId}
                  >
                    <SelectTrigger id="dup-property" className="h-9">
                      <SelectValue placeholder={tUnits('selectProperty')} />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="dup-floor" className="text-xs">
                    {tUnits('floor')} ({tCommon('optional')})
                  </Label>
                  <Input
                    id="dup-floor"
                    maxLength={30}
                    className="h-9"
                    placeholder={tUnits('floorPlaceholder')}
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                  />
                  <FloorQuickPresets value={floor} onSelect={setFloor} />
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 2: Copies & Unit Numbering */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-brand" />
                  <h3>{tUnits('duplicate.sectionCopies')}</h3>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleRegenerate}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{tUnits('duplicate.regenerate')}</span>
                </Button>
              </div>

              {/* Count Stepper + Quick Presets */}
              <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center justify-between gap-3 sm:justify-start">
                  <Label
                    htmlFor="dup-count"
                    className="text-xs font-medium text-foreground"
                  >
                    {tUnits('duplicate.copiesCount')}
                  </Label>
                  <div className="flex items-center gap-1" dir="ltr">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      disabled={copiesCount <= 1}
                      onClick={() => handleCountChange(copiesCount - 1)}
                      aria-label="-"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <Input
                      id="dup-count"
                      type="number"
                      min={1}
                      max={MAX_COPIES}
                      dir="ltr"
                      className="h-8 w-14 rounded-lg px-1 text-center text-sm font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      value={copiesCount}
                      onChange={(e) =>
                        handleCountChange(Number.parseInt(e.target.value, 10))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      disabled={copiesCount >= MAX_COPIES}
                      onClick={() => handleCountChange(copiesCount + 1)}
                      aria-label="+"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                  {QUICK_COPY_PRESETS.map((preset) => {
                    const active = copiesCount === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleCountChange(preset)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors',
                          active
                            ? 'border-brand/50 bg-brand-subtle text-brand'
                            : 'border-border/70 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground',
                        )}
                      >
                        ×{preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editable Unit Numbers Grid (No Nested Scrollbar) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">
                    {tUnits('duplicate.unitNumbersLabel')}
                  </Label>
                  <span
                    className="text-[11px] text-muted-foreground tabular-nums"
                    dir="ltr"
                  >
                    {unitNumbers.length} / {MAX_COPIES}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                  {unitNumbers.map((value, idx) => {
                    const trimmed = value.trim();
                    const isEmpty = trimmed.length === 0;
                    const isDup =
                      !isEmpty && validation.duplicateValues.has(trimmed);
                    const isTaken =
                      !isEmpty && validation.existingConflicts.has(trimmed);
                    const hasError = isEmpty || isDup || isTaken;

                    return (
                      <div
                        key={idx}
                        className={cn(
                          'group relative flex items-center rounded-lg border bg-background/50 transition-colors focus-within:ring-2 focus-within:ring-ring/40',
                          hasError
                            ? 'border-destructive focus-within:ring-destructive/40'
                            : 'border-border/70 focus-within:border-brand/50',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-8 w-7 shrink-0 items-center justify-center border-e text-[11px] font-semibold tabular-nums',
                            hasError
                              ? 'border-destructive/30 bg-destructive/10 text-destructive'
                              : 'border-border/60 bg-muted/40 text-muted-foreground',
                          )}
                        >
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          maxLength={60}
                          value={value}
                          onChange={(e) =>
                            handleUnitNumberChange(idx, e.target.value)
                          }
                          aria-invalid={hasError}
                          className="h-8 w-full min-w-0 bg-transparent px-2 text-sm font-medium text-foreground outline-none"
                        />
                        {unitNumbers.length > 1 ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                aria-label={tUnits('duplicate.removeItem')}
                                onClick={() => handleRemoveIndex(idx)}
                                className="me-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {tUnits('duplicate.removeItem')}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                      </div>
                    );
                  })}

                  {copiesCount < MAX_COPIES ? (
                    <button
                      type="button"
                      onClick={() => handleCountChange(copiesCount + 1)}
                      className="flex h-[34px] items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/80 text-xs font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:bg-brand-subtle/30 hover:text-brand"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{tUnits('duplicate.addAnother')}</span>
                    </button>
                  ) : null}
                </div>

                {/* Inline Validation Alert */}
                {!validation.isValid ? (
                  <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      {validation.hasEmpty
                        ? tUnits('duplicate.emptyUnitNumberError')
                        : validation.duplicateValues.size > 0
                          ? tUnits('duplicate.duplicateInBatchError')
                          : tUnits('duplicate.alreadyExistsError')}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          {/* Live Summary Strip */}
          <div className="shrink-0 border-t border-border/60 bg-muted/30 px-5 py-2.5 text-xs sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-foreground">
                {tUnits('duplicate.summaryReady', {
                  count: unitNumbers.length,
                })}
              </span>
              <span className="text-muted-foreground">
                {selectedProperty?.name ?? sourceUnit.propertyName ?? '—'}
                {floor.trim()
                  ? ` • ${tUnits('floor')}: ${formatFloorLabel(floor, locale)}`
                  : ''}
              </span>
            </div>
          </div>

          {/* Sticky Glass Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-white/40 px-5 py-3 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={duplicateMutation.isPending || !validation.isValid}
              className="gap-2"
            >
              {duplicateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>
                {tUnits('duplicate.submitCta', { count: unitNumbers.length })}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
