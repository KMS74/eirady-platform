'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale, TenantDto } from '@eirady/shared';
import {
  AlertCircle,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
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
  const HeaderIcon = tenant ? UserCheck : UserPlus;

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
      <DialogContent className="flex max-h-[90dvh] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-muted/25 px-4 py-4 pe-11 dark:bg-white/[0.02] sm:px-6 sm:py-5 sm:pe-12">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/20">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {tenant ? tTenants('editTenant') : tTenants('addTenant')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {tenant
                  ? tTenants('form.editSubtitle')
                  : tTenants('form.addSubtitle')}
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
            {/* Section 1: Identity */}
            <div className="space-y-3.5">
              <p className="text-xs font-semibold text-muted-foreground">
                {tTenants('form.sectionIdentity')}
              </p>

              <div className="space-y-1.5">
                <Label
                  htmlFor="tenant-name"
                  className="flex items-center gap-1"
                >
                  <span>{tTenants('fullName')}</span>
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
                <div className="relative">
                  <User className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="tenant-name"
                    placeholder={tTenants('form.fullNamePlaceholder')}
                    aria-invalid={Boolean(errors.fullName)}
                    className={cn(
                      'ps-9',
                      errors.fullName &&
                        'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                    )}
                    {...register('fullName')}
                  />
                </div>
                {errors.fullName ? (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.fullName.message}</span>
                  </p>
                ) : null}
              </div>
            </div>

            {/* Section 2: Contact Details */}
            <div className="space-y-3.5 border-t border-border/70 pt-4">
              <p className="text-xs font-semibold text-muted-foreground">
                {tTenants('form.sectionContact')}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="tenant-phone"
                    className="flex items-center gap-1"
                  >
                    <span>{tTenants('phone')}</span>
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                  </Label>
                  <div className="relative" dir="ltr">
                    <Phone className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="tenant-phone"
                      type="tel"
                      placeholder={tTenants('form.phonePlaceholder')}
                      aria-invalid={Boolean(errors.phone)}
                      className={cn(
                        'ps-9',
                        errors.phone &&
                          'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                      )}
                      {...register('phone')}
                    />
                  </div>
                  {errors.phone ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.phone.message}</span>
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="tenant-email"
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{tTenants('email')}</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon('optional')}
                    </span>
                  </Label>
                  <div className="relative" dir="ltr">
                    <Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="tenant-email"
                      type="email"
                      placeholder={tTenants('form.emailPlaceholder')}
                      aria-invalid={Boolean(errors.email)}
                      className={cn(
                        'ps-9',
                        errors.email &&
                          'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
                      )}
                      {...register('email')}
                    />
                  </div>
                  {errors.email ? (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.email.message}</span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-brand/20 bg-brand-subtle/40 px-3 py-2 text-xs text-muted-foreground dark:bg-brand/10">
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{tTenants('form.phoneHint')}</span>
              </div>
            </div>

            {/* Section 3: Notes */}
            <div className="space-y-1.5 border-t border-border/70 pt-4">
              <Label
                htmlFor="tenant-notes"
                className="flex items-center justify-between gap-2"
              >
                <span>{tCommon('notes')}</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  {tCommon('optional')}
                </span>
              </Label>
              <Textarea
                id="tenant-notes"
                rows={3}
                placeholder={tTenants('form.notesPlaceholder')}
                {...register('notes')}
              />
              {errors.notes ? (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.notes.message}</span>
                </p>
              ) : null}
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
                {tenant
                  ? tTenants('form.submitUpdate')
                  : tTenants('form.submitCreate')}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
