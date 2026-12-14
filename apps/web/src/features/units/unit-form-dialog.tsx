'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  UnitAdministrativeStatus,
  UnitType,
  type PropertyDto,
  type SupportedLocale,
  type UnitDto,
} from '@pms/shared';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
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
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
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
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {unit ? tUnits('editUnit') : tUnits('addUnit')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {!unit ? (
            <div className="space-y-1.5">
              <Label htmlFor="unit-property">{tUnits('property')}</Label>
              <Controller
                control={control}
                name="propertyId"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    disabled={Boolean(defaultPropertyId)}
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="unit-property">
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
                <p className="text-xs text-destructive">
                  {errors.propertyId.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit-number">{tUnits('unitNumber')}</Label>
              <Input id="unit-number" {...register('unitNumber')} />
              {errors.unitNumber ? (
                <p className="text-xs text-destructive">
                  {errors.unitNumber.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="unit-floor">
                {tUnits('floor')} ({tCommon('optional')})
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit-type">{tUnits('unitType')}</Label>
              <Controller
                control={control}
                name="unitType"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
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
              <Label htmlFor="unit-area">
                {tUnits('areaSqm')} ({tCommon('optional')})
              </Label>
              <Input
                id="unit-area"
                type="number"
                step="0.01"
                dir="ltr"
                {...register('areaSqm')}
              />
              {errors.areaSqm ? (
                <p className="text-xs text-destructive">
                  {errors.areaSqm.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit-admin">{tUnits('adminStatus')}</Label>
            <Controller
              control={control}
              name="administrativeStatus"
              render={({ field }) => (
                <Select
                  dir={dir}
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="unit-admin">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIT_ADMIN_VALUES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {tUnits(`adminStatuses.${st}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit-notes">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="unit-notes" {...register('notes')} />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tCommon('save')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
