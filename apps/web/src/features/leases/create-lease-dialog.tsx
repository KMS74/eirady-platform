'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AttachmentEntityType, type SupportedLocale } from '@pms/shared';
import { FileText, Loader2, Upload } from 'lucide-react';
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
import { uploadAttachmentFile } from '@/features/attachments/api';
import { useProperties } from '@/features/properties/hooks';
import { useTenants } from '@/features/tenants/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { useCreateLease } from './hooks';

const createLeaseSchema = z
  .object({
    propertyId: z.string().uuid(),
    unitId: z.string().uuid(),
    tenantId: z.string().uuid(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    monthlyRent: z.coerce.number().positive(),
    dueDay: z.coerce.number().int().min(1).max(31),
    securityDeposit: z.coerce.number().min(0),
    status: z.enum(['ACTIVE', 'DRAFT']),
    notes: z.string().max(3000).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    params: { i18nKey: 'endDateAfterStart' },
    path: ['endDate'],
  });

type CreateLeaseFormValues = z.infer<typeof createLeaseSchema>;

export function CreateLeaseDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (leaseId: string) => void;
}) {
  const tLeases = useTranslations('leases');
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const tenantsQuery = useTenants({ limit: 100 });
  const createLeaseMutation = useCreateLease();

  const [uploadingFile, setUploadingFile] = React.useState(false);
  const [uploadedAttachment, setUploadedAttachment] = React.useState<{
    id: string;
    name: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateLeaseFormValues>({
    resolver: zodResolver(createLeaseSchema),
    defaultValues: {
      propertyId: '',
      unitId: '',
      tenantId: '',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: '',
      monthlyRent: 0,
      dueDay: 1,
      securityDeposit: 0,
      status: 'ACTIVE',
      notes: '',
    },
  });

  const selectedPropertyId = watch('propertyId');
  const unitsQuery = useUnits({
    propertyId: selectedPropertyId || undefined,
    limit: 100,
  });

  React.useEffect(() => {
    if (open) {
      setUploadedAttachment(null);
      reset({
        propertyId: propertiesQuery.data?.data[0]?.id ?? '',
        unitId: '',
        tenantId: tenantsQuery.data?.data[0]?.id ?? '',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        monthlyRent: 0,
        dueDay: 1,
        securityDeposit: 0,
        status: 'ACTIVE',
        notes: '',
      });
    }
  }, [open, propertiesQuery.data, tenantsQuery.data, reset]);

  React.useEffect(() => {
    setValue('unitId', '');
  }, [selectedPropertyId, setValue]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    setUploadingFile(true);
    try {
      const uploaded = await uploadAttachmentFile(
        AttachmentEntityType.LEASE,
        file,
      );
      setUploadedAttachment({ id: uploaded.id, name: uploaded.originalName });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setUploadingFile(false);
    }
  };

  const onSubmit = async (values: CreateLeaseFormValues) => {
    try {
      const created = await createLeaseMutation.mutateAsync({
        ...values,
        contractAttachmentId: uploadedAttachment?.id,
        notes: values.notes?.trim() || undefined,
      });
      onOpenChange(false);
      onCreated?.(created.id);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const properties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];
  const tenants = tenantsQuery.data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tLeases('addLease')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lease-property">{tLeases('property')}</Label>
              <NativeSelect id="lease-property" {...register('propertyId')}>
                <option value="">{tLeases('selectProperty')}</option>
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

            <div className="space-y-1.5">
              <Label htmlFor="lease-unit">{tLeases('unit')}</Label>
              <NativeSelect
                id="lease-unit"
                disabled={!selectedPropertyId}
                {...register('unitId')}
              >
                <option value="">{tLeases('selectUnit')}</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unitNumber} (
                    {tUnits(`occupancyStatuses.${u.occupancyStatus}`)})
                  </option>
                ))}
              </NativeSelect>
              {errors.unitId ? (
                <p className="text-xs text-destructive">
                  {errors.unitId.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lease-tenant">{tLeases('tenant')}</Label>
            <NativeSelect id="lease-tenant" {...register('tenantId')}>
              <option value="">{tLeases('selectTenant')}</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.fullName} — {tenant.phone}
                </option>
              ))}
            </NativeSelect>
            {errors.tenantId ? (
              <p className="text-xs text-destructive">
                {errors.tenantId.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lease-start">{tLeases('startDate')}</Label>
              <Input
                id="lease-start"
                type="date"
                dir="ltr"
                {...register('startDate')}
              />
              {errors.startDate ? (
                <p className="text-xs text-destructive">
                  {errors.startDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lease-end">{tLeases('endDate')}</Label>
              <Input
                id="lease-end"
                type="date"
                dir="ltr"
                {...register('endDate')}
              />
              {errors.endDate ? (
                <p className="text-xs text-destructive">
                  {errors.endDate.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="lease-rent">{tLeases('monthlyRent')}</Label>
              <Input
                id="lease-rent"
                type="number"
                step="0.01"
                dir="ltr"
                {...register('monthlyRent')}
              />
              {errors.monthlyRent ? (
                <p className="text-xs text-destructive">
                  {errors.monthlyRent.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lease-due-day">{tLeases('dueDay')}</Label>
              <Input
                id="lease-due-day"
                type="number"
                min={1}
                max={31}
                dir="ltr"
                {...register('dueDay')}
              />
              {errors.dueDay ? (
                <p className="text-xs text-destructive">
                  {errors.dueDay.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lease-deposit">
                {tLeases('securityDeposit')}
              </Label>
              <Input
                id="lease-deposit"
                type="number"
                step="0.01"
                dir="ltr"
                {...register('securityDeposit')}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {tLeases('dueDayHint')}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lease-status">{tLeases('initialStatus')}</Label>
              <NativeSelect id="lease-status" {...register('status')}>
                <option value="ACTIVE">{tLeases('statuses.ACTIVE')}</option>
                <option value="DRAFT">{tLeases('statuses.DRAFT')}</option>
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lease-contract">
                {tLeases('contractFile')} ({tCommon('optional')})
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="lease-contract"
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  disabled={uploadingFile}
                  onChange={(e) => void handleFileChange(e)}
                />
                {uploadingFile ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
              </div>
              {uploadedAttachment ? (
                <p className="flex items-center gap-1 text-xs text-emerald-700">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{uploadedAttachment.name}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lease-notes">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="lease-notes" {...register('notes')} />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createLeaseMutation.isPending || uploadingFile}
            >
              {createLeaseMutation.isPending ? (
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
