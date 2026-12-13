'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale, TenantDto } from '@pms/shared';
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
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  fullNameSchema,
  optionalEmailSchema,
  requiredPhoneSchema,
} from '@/lib/validations/schemas';
import { useCreateTenant, useUpdateTenant } from './hooks';

const tenantFormSchema = z.object({
  fullName: fullNameSchema(160),
  phone: requiredPhoneSchema,
  email: optionalEmailSchema(255),
  notes: z.string().trim().max(3000).optional(),
});

type TenantFormValues = z.infer<typeof tenantFormSchema>;

export function TenantFormDialog({
  open,
  onOpenChange,
  tenant,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenant?: TenantDto | null;
}) {
  const tTenants = useTranslations('tenants');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const createMutation = useCreateTenant();
  const updateMutation = useUpdateTenant();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TenantFormValues>({
    resolver: zodResolver(tenantFormSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      notes: '',
    },
  });

  React.useEffect(() => {
    if (open) {
      if (tenant) {
        reset({
          fullName: tenant.fullName,
          phone: tenant.phone,
          email: tenant.email ?? '',
          notes: tenant.notes ?? '',
        });
      } else {
        reset({
          fullName: '',
          phone: '',
          email: '',
          notes: '',
        });
      }
    }
  }, [open, tenant, reset]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: TenantFormValues) => {
    try {
      if (tenant) {
        await updateMutation.mutateAsync({
          id: tenant.id,
          payload: {
            fullName: values.fullName,
            phone: values.phone,
            email: values.email || null,
            notes: values.notes || null,
          },
        });
      } else {
        await createMutation.mutateAsync({
          fullName: values.fullName,
          phone: values.phone,
          email: values.email || undefined,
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
            {tenant ? tTenants('editTenant') : tTenants('addTenant')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="tenant-name">{tTenants('fullName')}</Label>
            <Input id="tenant-name" {...register('fullName')} />
            {errors.fullName ? (
              <p className="text-xs text-destructive">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tenant-phone">{tTenants('phone')}</Label>
              <Input
                id="tenant-phone"
                type="tel"
                dir="ltr"
                {...register('phone')}
              />
              {errors.phone ? (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tenant-email">
                {tTenants('email')} ({tCommon('optional')})
              </Label>
              <Input
                id="tenant-email"
                type="email"
                dir="ltr"
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tenant-notes">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="tenant-notes" {...register('notes')} />
            {errors.notes ? (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            ) : null}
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
