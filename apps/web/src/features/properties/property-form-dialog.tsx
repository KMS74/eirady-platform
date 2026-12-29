'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PropertyType,
  type PropertyDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertCircle,
  Building,
  Building2,
  Home,
  Layers,
  Loader2,
  MapPin,
  MoreHorizontal,
  Store,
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';
import { requiredTextSchema } from '@/lib/validations/schemas';
import { useCreateProperty, useUpdateProperty } from './hooks';

const PROPERTY_TYPE_VALUES = [
  PropertyType.RESIDENTIAL_BUILDING,
  PropertyType.APARTMENT,
  PropertyType.VILLA,
  PropertyType.COMMERCIAL,
  PropertyType.MIXED_USE,
  PropertyType.OTHER,
] as const;

const PROPERTY_TYPE_ICONS: Record<
  (typeof PROPERTY_TYPE_VALUES)[number],
  React.ComponentType<{ className?: string }>
> = {
  [PropertyType.RESIDENTIAL_BUILDING]: Building2,
  [PropertyType.APARTMENT]: Building,
  [PropertyType.VILLA]: Home,
  [PropertyType.COMMERCIAL]: Store,
  [PropertyType.MIXED_USE]: Layers,
  [PropertyType.OTHER]: MoreHorizontal,
};

const EGYPT_CITY_PRESETS = [
  { ar: 'القاهرة', en: 'Cairo' },
  { ar: 'الجيزة', en: 'Giza' },
  { ar: 'الإسكندرية', en: 'Alexandria' },
  { ar: 'القاهرة الجديدة', en: 'New Cairo' },
  { ar: '6 أكتوبر', en: '6th of October' },
] as const;

const propertyFormSchema = z.object({
  name: requiredTextSchema(2, 180, 'propertyNameRequired'),
  propertyType: z.enum(PROPERTY_TYPE_VALUES),
  city: requiredTextSchema(2, 100, 'cityRequired'),
  district: z.string().trim().max(100).optional(),
  address: requiredTextSchema(3, 300, 'addressRequired'),
  description: z.string().trim().max(3000).optional(),
});

type PropertyFormValues = z.infer<typeof propertyFormSchema>;

export function PropertyFormDialog({
  open,
  onOpenChange,
  property,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  property?: PropertyDto | null;
}) {
  const tProp = useTranslations('properties');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const isAr = locale === 'ar';

  const createMutation = useCreateProperty();
  const updateMutation = useUpdateProperty();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: {
      name: '',
      propertyType: PropertyType.RESIDENTIAL_BUILDING,
      city: '',
      district: '',
      address: '',
      description: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      if (property) {
        reset({
          name: property.name,
          propertyType: property.propertyType,
          city: property.city,
          district: property.district ?? '',
          address: property.address,
          description: property.description ?? '',
        });
      } else {
        reset({
          name: '',
          propertyType: PropertyType.RESIDENTIAL_BUILDING,
          city: '',
          district: '',
          address: '',
          description: '',
        });
      }
    }
  }, [open, property, reset]);

  const currentCity = watch('city');
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: PropertyFormValues) => {
    try {
      if (property) {
        await updateMutation.mutateAsync({
          id: property.id,
          payload: {
            ...values,
            district: values.district || null,
            description: values.description || null,
          },
        });
      } else {
        await createMutation.mutateAsync({
          ...values,
          district: values.district || undefined,
          description: values.description || undefined,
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
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {property ? tProp('editProperty') : tProp('addProperty')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {property
                  ? tProp('form.editSubtitle')
                  : tProp('form.addSubtitle')}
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
            {/* Section 1: Basic Info */}
            <div className="space-y-4">
              <p className="text-xs font-semibold text-muted-foreground">
                {tProp('form.sectionBasics')}
              </p>

              <div className="space-y-1.5">
                <Label htmlFor="prop-name" className="flex items-center gap-1">
                  <span>{tProp('name')}</span>
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
                <Input
                  id="prop-name"
                  placeholder={tProp('form.namePlaceholder')}
                  aria-invalid={Boolean(errors.name)}
                  className={cn(
                    errors.name &&
                      'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                  )}
                  {...register('name')}
                />
                {errors.name ? (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.name.message}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>{tProp('type')}</Label>
                <Controller
                  control={control}
                  name="propertyType"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tProp('type')}
                      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                    >
                      {PROPERTY_TYPE_VALUES.map((pt) => {
                        const Icon = PROPERTY_TYPE_ICONS[pt];
                        const selected = field.value === pt;
                        return (
                          <button
                            key={pt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(pt)}
                            className={cn(
                              'flex items-center gap-2 rounded-xl border px-2.5 py-2.5 text-start text-xs font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-2.5 sm:px-3',
                              selected
                                ? 'border-brand bg-brand/10 text-foreground shadow-xs ring-1 ring-brand/25 dark:bg-brand/15'
                                : 'border-border/80 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                            )}
                          >
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0',
                                selected
                                  ? 'text-brand'
                                  : 'text-muted-foreground',
                              )}
                            />
                            <span className="line-clamp-2 leading-tight">
                              {tProp(`types.${pt}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Section 2: Location */}
            <div className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                <span>{tProp('form.sectionLocation')}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prop-city" className="flex items-center gap-1">
                    <span>{tProp('city')}</span>
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                  </Label>
                  <Input
                    id="prop-city"
                    placeholder={tProp('form.cityPlaceholder')}
                    aria-invalid={Boolean(errors.city)}
                    className={cn(
                      errors.city &&
                        'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                    )}
                    {...register('city')}
                  />
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {EGYPT_CITY_PRESETS.map((preset) => {
                      const label = isAr ? preset.ar : preset.en;
                      const isActive =
                        currentCity.trim().toLowerCase() ===
                        label.toLowerCase();
                      return (
                        <button
                          key={preset.en}
                          type="button"
                          onClick={() =>
                            setValue('city', label, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                          className={cn(
                            'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                            isActive
                              ? 'border-brand/50 bg-brand-subtle text-brand'
                              : 'border-border/70 bg-muted/35 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground',
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {errors.city ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.city.message}</span>
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="prop-district"
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{tProp('district')}</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon('optional')}
                    </span>
                  </Label>
                  <Input
                    id="prop-district"
                    placeholder={tProp('form.districtPlaceholder')}
                    {...register('district')}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-address" className="flex items-center gap-1">
                  <span>{tProp('address')}</span>
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
                <Input
                  id="prop-address"
                  placeholder={tProp('form.addressPlaceholder')}
                  aria-invalid={Boolean(errors.address)}
                  className={cn(
                    errors.address &&
                      'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                  )}
                  {...register('address')}
                />
                {errors.address ? (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.address.message}</span>
                  </p>
                ) : null}
              </div>
            </div>

            {/* Section 3: Description */}
            <div className="space-y-2 border-t border-border/70 pt-5">
              <Label
                htmlFor="prop-desc"
                className="flex items-center justify-between gap-2"
              >
                <span>{tProp('description')}</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  {tCommon('optional')}
                </span>
              </Label>
              <Textarea
                id="prop-desc"
                rows={3}
                placeholder={tProp('form.descriptionPlaceholder')}
                {...register('description')}
              />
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
                {property
                  ? tProp('form.submitUpdate')
                  : tProp('form.submitCreate')}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
