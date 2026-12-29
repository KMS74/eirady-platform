'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  UnitAdministrativeStatus,
  UnitType,
  type PropertyDto,
  type SupportedLocale,
  type UnitDto,
} from '@eirady/shared';
import {
  AlertCircle,
  Building2,
  DoorOpen,
  Hash,
  Loader2,
  Ruler,
  SlidersHorizontal,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';
import {
  requiredTextSchema,
  requiredUuidSchema,
  optionalPositiveAreaSchema,
} from '@/lib/validations/schemas';
import { FloorQuickPresets } from './floor-display';
import { useCreateUnit, useUpdateUnit } from './hooks';

const UNIT_TYPE_VALUES = [
  UnitType.APARTMENT,
  UnitType.STUDIO,
  UnitType.DUPLEX,
  UnitType.PENTHOUSE,
  UnitType.VILLA,
  UnitType.SHOP,
  UnitType.OFFICE,
  UnitType.WAREHOUSE,
  UnitType.OTHER,
] as const;

const UNIT_ADMIN_VALUES = [
  UnitAdministrativeStatus.ACTIVE,
  UnitAdministrativeStatus.MAINTENANCE,
  UnitAdministrativeStatus.ARCHIVED,
] as const;

const ADMIN_STATUS_DOT: Record<
  (typeof UNIT_ADMIN_VALUES)[number],
  string
> = {
  [UnitAdministrativeStatus.ACTIVE]: 'bg-emerald-500',
  [UnitAdministrativeStatus.MAINTENANCE]: 'bg-amber-500',
  [UnitAdministrativeStatus.ARCHIVED]: 'bg-slate-400',
};

const unitFormSchema = z.object({
  propertyId: requiredUuidSchema('selectProperty'),
  unitNumber: requiredTextSchema(1, 60, 'unitNumberRequired'),
  floor: z.string().trim().max(30).optional(),
  unitType: z.enum(UNIT_TYPE_VALUES),
  areaSqm: optionalPositiveAreaSchema,
  administrativeStatus: z.enum(UNIT_ADMIN_VALUES),
  notes: z.string().trim().max(2000).optional(),
});

type UnitFormValues = z.infer<typeof unitFormSchema>;

export function UnitFormDialog({
  open,
  onOpenChange,
  properties,
  defaultPropertyId,
  unit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  properties: readonly PropertyDto[];
  defaultPropertyId?: string;
  unit?: UnitDto | null;
}) {
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const createMutation = useCreateUnit();
  const updateMutation = useUpdateUnit();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: {
      propertyId: defaultPropertyId ?? properties[0]?.id ?? '',
      unitNumber: '',
      floor: '',
      unitType: UnitType.APARTMENT,
      areaSqm: '',
      administrativeStatus: UnitAdministrativeStatus.ACTIVE,
      notes: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      if (unit) {
        reset({
          propertyId: unit.propertyId,
          unitNumber: unit.unitNumber,
          floor: unit.floor ?? '',
          unitType: unit.unitType,
          areaSqm: unit.areaSqm ?? '',
          administrativeStatus: unit.administrativeStatus,
          notes: unit.notes ?? '',
        });
      } else {
        reset({
          propertyId: defaultPropertyId ?? properties[0]?.id ?? '',
          unitNumber: '',
          floor: '',
          unitType: UnitType.APARTMENT,
          areaSqm: '',
          administrativeStatus: UnitAdministrativeStatus.ACTIVE,
          notes: '',
        });
      }
    }
  }, [open, unit, defaultPropertyId, properties, reset]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: UnitFormValues) => {
    const parsedArea =
      values.areaSqm && values.areaSqm.length > 0
        ? Number(values.areaSqm)
        : undefined;

    try {
      if (unit) {
        await updateMutation.mutateAsync({
          id: unit.id,
          payload: {
            unitNumber: values.unitNumber,
            floor: values.floor || null,
            unitType: values.unitType,
            areaSqm: parsedArea ?? null,
            administrativeStatus: values.administrativeStatus,
            notes: values.notes || null,
          },
        });
      } else {
        await createMutation.mutateAsync({
          propertyId: values.propertyId,
          unitNumber: values.unitNumber,
          floor: values.floor || undefined,
          unitType: values.unitType,
          areaSqm: parsedArea,
          administrativeStatus: values.administrativeStatus,
          notes: values.notes || undefined,
        });
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-muted/25 px-4 py-4 pe-11 dark:bg-white/[0.02] sm:px-6 sm:py-5 sm:pe-12">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/20">
              <DoorOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {unit ? tUnits('editUnit') : tUnits('addUnit')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {unit
                  ? tUnits('form.editSubtitle')
                  : tUnits('form.addSubtitle')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable Form Body */}
          <div className="dialog-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            {/* Section 1: Property & Unit Identification */}
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 text-brand" />
                <span>{tUnits('form.sectionIdentity')}</span>
              </div>

              {!unit ? (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="unit-property"
                    className="flex items-center gap-1"
                  >
                    <span>{tUnits('property')}</span>
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                  </Label>
                  <Controller
                    control={control}
                    name="propertyId"
                    render={({ field }) => (
                      <Select
                        items={Object.fromEntries(
                          properties.map((p) => [p.id, p.name]),
                        )}
                        disabled={Boolean(defaultPropertyId)}
                        value={field.value || null}
                        onValueChange={(v) => field.onChange(v ?? '')}
                      >
                        <SelectTrigger
                          id="unit-property"
                          className={cn(
                            errors.propertyId && 'border-destructive',
                          )}
                        >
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
                    )}
                  />
                  {errors.propertyId ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.propertyId.message}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="unit-number"
                    className="flex items-center gap-1"
                  >
                    <span>{tUnits('unitNumber')}</span>
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                  </Label>
                  <div className="relative">
                    <Hash className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="unit-number"
                      placeholder={tUnits('form.unitNumberPlaceholder')}
                      aria-invalid={Boolean(errors.unitNumber)}
                      className={cn(
                        'ps-9',
                        errors.unitNumber &&
                          'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                      )}
                      {...register('unitNumber')}
                    />
                  </div>
                  {errors.unitNumber ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.unitNumber.message}</span>
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="unit-floor"
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{tUnits('floor')}</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon('optional')}
                    </span>
                  </Label>
                  <Input
                    id="unit-floor"
                    placeholder={tUnits('floorPlaceholder')}
                    {...register('floor')}
                  />
                  <FloorQuickPresets
                    value={watch('floor')}
                    onSelect={(val) =>
                      setValue('floor', val, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Specifications */}
            <div className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Ruler className="h-3.5 w-3.5 text-brand" />
                <span>{tUnits('form.sectionSpecs')}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="unit-type"
                    className="flex min-h-5 items-center"
                  >
                    {tUnits('unitType')}
                  </Label>
                  <Controller
                    control={control}
                    name="unitType"
                    render={({ field }) => (
                      <Select
                        items={Object.fromEntries(
                          UNIT_TYPE_VALUES.map((ut) => [
                            ut,
                            tUnits(`types.${ut}`),
                          ]),
                        )}
                        value={field.value}
                        onValueChange={(v) => {
                          if (v) field.onChange(v);
                        }}
                      >
                        <SelectTrigger id="unit-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {UNIT_TYPE_VALUES.map((ut) => (
                            <SelectItem key={ut} value={ut}>
                              {tUnits(`types.${ut}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="unit-area"
                    className="flex min-h-5 items-center justify-between gap-2"
                  >
                    <span>{tUnits('areaSqm')}</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon('optional')}
                    </span>
                  </Label>
                  <InputGroup>
                    <InputGroupInput
                      id="unit-area"
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      placeholder={tUnits('form.areaPlaceholder')}
                      aria-invalid={Boolean(errors.areaSqm)}
                      className="tabular-nums rtl:text-right"
                      {...register('areaSqm')}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{tUnits('form.sqmUnit')}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.areaSqm ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.areaSqm.message}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Section 3: Status & Notes */}
            <div className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-brand" />
                <span>{tUnits('form.sectionStatus')}</span>
              </div>

              <div className="space-y-2">
                <Label>{tUnits('adminStatus')}</Label>
                <Controller
                  control={control}
                  name="administrativeStatus"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tUnits('adminStatus')}
                      className="grid gap-2 sm:grid-cols-3"
                    >
                      {UNIT_ADMIN_VALUES.map((st) => {
                        const selected = field.value === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(st)}
                            className={cn(
                              'flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-start transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                              selected
                                ? 'border-brand bg-brand/10 text-foreground shadow-xs ring-1 ring-brand/25 dark:bg-brand/15'
                                : 'border-border/80 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                            )}
                          >
                            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                              <span
                                aria-hidden
                                className={cn(
                                  'h-2 w-2 rounded-full',
                                  ADMIN_STATUS_DOT[st],
                                )}
                              />
                              <span>{tUnits(`adminStatuses.${st}`)}</span>
                            </span>
                            <span className="text-[11px] leading-snug text-muted-foreground">
                              {tUnits(`form.adminStatusHints.${st}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="unit-notes"
                  className="flex items-center justify-between gap-2"
                >
                  <span>{tCommon('notes')}</span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {tCommon('optional')}
                  </span>
                </Label>
                <Textarea
                  id="unit-notes"
                  rows={3}
                  placeholder={tUnits('form.notesPlaceholder')}
                  {...register('notes')}
                />
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-muted/25 px-4 py-3.5 dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>
                {unit ? tUnits('form.submitUpdate') : tUnits('form.submitCreate')}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
