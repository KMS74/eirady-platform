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
import { useForm } from 'react-hook-form';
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
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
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
  propertyId: z.string().uuid(),
  unitNumber: z.string().trim().min(1).max(60),
  floor: z.string().trim().max(30).optional(),
  unitType: z.enum(UNIT_TYPE_VALUES),
  areaSqm: z.string().trim().optional(),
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
  const tValidation = useTranslations('validation');
  const locale = useLocale() as SupportedLocale;

  const createMutation = useCreateUnit();
  const updateMutation = useUpdateUnit();

  const {
    register,
    handleSubmit,
    reset,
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

    if (
      parsedArea !== undefined &&
      (!Number.isFinite(parsedArea) || parsedArea <= 0)
    ) {
      toast.error(tValidation('positiveArea'));
      return;
    }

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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!unit ? (
            <div className="space-y-1.5">
              <Label htmlFor="unit-property">{tUnits('property')}</Label>
              <NativeSelect
                id="unit-property"
                disabled={Boolean(defaultPropertyId)}
                {...register('propertyId')}
              >
                <option value="" disabled>
                  {tUnits('selectProperty')}
                </option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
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
              <Input id="unit-floor" {...register('floor')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit-type">{tUnits('unitType')}</Label>
              <NativeSelect id="unit-type" {...register('unitType')}>
                {UNIT_TYPE_VALUES.map((ut) => (
                  <option key={ut} value={ut}>
                    {tUnits(`types.${ut}`)}
                  </option>
                ))}
              </NativeSelect>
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
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit-admin">{tUnits('adminStatus')}</Label>
            <NativeSelect
              id="unit-admin"
              {...register('administrativeStatus')}
            >
              {UNIT_ADMIN_VALUES.map((st) => (
                <option key={st} value={st}>
                  {tUnits(`adminStatuses.${st}`)}
                </option>
              ))}
            </NativeSelect>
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
