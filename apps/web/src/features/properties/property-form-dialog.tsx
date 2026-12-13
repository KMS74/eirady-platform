'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PropertyType,
  type PropertyDto,
  type SupportedLocale,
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
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const createMutation = useCreateProperty();
  const updateMutation = useUpdateProperty();

  const {
    register,
    control,
    handleSubmit,
    reset,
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {property ? tProp('editProperty') : tProp('addProperty')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="prop-name">{tProp('name')}</Label>
            <Input id="prop-name" {...register('name')} />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prop-type">{tProp('type')}</Label>
              <Controller
                control={control}
                name="propertyType"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="prop-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPE_VALUES.map((pt) => (
                        <SelectItem key={pt} value={pt}>
                          {tProp(`types.${pt}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prop-city">{tProp('city')}</Label>
              <Input id="prop-city" {...register('city')} />
              {errors.city ? (
                <p className="text-xs text-destructive">
                  {errors.city.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prop-district">
                {tProp('district')} ({tCommon('optional')})
              </Label>
              <Input id="prop-district" {...register('district')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prop-address">{tProp('address')}</Label>
              <Input id="prop-address" {...register('address')} />
              {errors.address ? (
                <p className="text-xs text-destructive">
                  {errors.address.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prop-desc">
              {tProp('description')} ({tCommon('optional')})
            </Label>
            <Textarea id="prop-desc" {...register('description')} />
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
