'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  ExpenseCategory,
  PaymentMethod,
  type SupportedLocale,
} from '@pms/shared';
import { FileText, Loader2, Upload } from 'lucide-react';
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
import { uploadAttachmentFile } from '@/features/attachments/api';
import { useProperties } from '@/features/properties/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { useCreateExpense } from './hooks';

const CATEGORY_VALUES = [
  ExpenseCategory.MAINTENANCE,
  ExpenseCategory.REPAIRS,
  ExpenseCategory.UTILITIES,
  ExpenseCategory.CLEANING,
  ExpenseCategory.PROPERTY_FEES,
  ExpenseCategory.TAXES_AND_GOV_FEES,
  ExpenseCategory.OTHER,
] as const;

const PAYMENT_METHOD_VALUES = [
  PaymentMethod.CASH,
  PaymentMethod.INSTAPAY,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

const createExpenseSchema = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().optional(),
  category: z.enum(CATEGORY_VALUES),
  amount: z.coerce.number().positive(),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
  vendor: z.string().trim().max(160).optional(),
  description: z.string().trim().min(3).max(3000),
});

type CreateExpenseValues = z.infer<typeof createExpenseSchema>;

export function RecordExpenseDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const tExp = useTranslations('expenses');
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const createExpenseMutation = useCreateExpense();

  const [uploading, setUploading] = React.useState(false);
  const [invoiceAttachment, setInvoiceAttachment] = React.useState<{
    id: string;
    name: string;
  } | null>(null);
  const [idempotencyKey, setIdempotencyKey] = React.useState('');

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateExpenseValues>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      propertyId: '',
      unitId: '__whole__',
      category: ExpenseCategory.MAINTENANCE,
      amount: 0,
      expenseDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.CASH,
      vendor: '',
      description: '',
    },
  });

  const selectedPropertyId = watch('propertyId');
  const unitsQuery = useUnits({
    propertyId: selectedPropertyId || undefined,
    limit: 100,
  });

  React.useEffect(() => {
    if (open) {
      const freshKey =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? `exp-${crypto.randomUUID()}`
          : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      setIdempotencyKey(freshKey);
      setInvoiceAttachment(null);
      reset({
        propertyId: propertiesQuery.data?.data[0]?.id ?? '',
        unitId: '__whole__',
        category: ExpenseCategory.MAINTENANCE,
        amount: 0,
        expenseDate: new Date().toISOString().slice(0, 10),
        paymentMethod: PaymentMethod.CASH,
        vendor: '',
        description: '',
      });
    }
  }, [open, propertiesQuery.data, reset]);

  React.useEffect(() => {
    setValue('unitId', '__whole__');
  }, [selectedPropertyId, setValue]);

  const handleUploadInvoice = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadAttachmentFile(
        AttachmentEntityType.EXPENSE,
        file,
      );
      setInvoiceAttachment({ id: uploaded.id, name: uploaded.originalName });
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: CreateExpenseValues) => {
    try {
      await createExpenseMutation.mutateAsync({
        propertyId: values.propertyId,
        unitId:
          values.unitId && values.unitId !== '__whole__'
            ? values.unitId
            : undefined,
        category: values.category,
        amount: values.amount,
        expenseDate: values.expenseDate,
        paymentMethod: values.paymentMethod,
        vendor: values.vendor || undefined,
        description: values.description,
        attachmentId: invoiceAttachment?.id,
        idempotencyKey,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const properties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tExp('recordExpense')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp-property">{tExp('property')}</Label>
              <Controller
                control={control}
                name="propertyId"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="exp-property">
                      <SelectValue placeholder={tLeases('selectProperty')} />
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

            <div className="space-y-1.5">
              <Label htmlFor="exp-unit">{tExp('unitOptional')}</Label>
              <Controller
                control={control}
                name="unitId"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    disabled={!selectedPropertyId}
                    value={field.value || '__whole__'}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="exp-unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__whole__">
                        {tExp('wholeProperty')}
                      </SelectItem>
                      {units.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.unitNumber}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-category">{tExp('category')}</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="exp-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_VALUES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {tExp(`categories.${cat}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">{tExp('amount')}</Label>
              <Input
                id="exp-amount"
                type="number"
                step="0.01"
                dir="ltr"
                {...register('amount')}
              />
              {errors.amount ? (
                <p className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exp-date">{tExp('expenseDate')}</Label>
              <Input
                id="exp-date"
                type="date"
                dir="ltr"
                {...register('expenseDate')}
              />
              {errors.expenseDate ? (
                <p className="text-xs text-destructive">
                  {errors.expenseDate.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp-method">{tExp('paymentMethod')}</Label>
              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <Select
                    dir={dir}
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger id="exp-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHOD_VALUES.map((pm) => (
                        <SelectItem key={pm} value={pm}>
                          {tLeases(`paymentMethods.${pm}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exp-vendor">
                {tExp('vendor')} ({tCommon('optional')})
              </Label>
              <Input id="exp-vendor" {...register('vendor')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-desc">{tExp('description')}</Label>
            <Textarea id="exp-desc" {...register('description')} />
            {errors.description ? (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-invoice">{tExp('invoiceFile')}</Label>
            <div className="flex items-center gap-2">
              <Input
                id="exp-invoice"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(e) => void handleUploadInvoice(e)}
              />
              {uploading ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <Upload className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
            </div>
            {invoiceAttachment ? (
              <p className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                <FileText className="h-3.5 w-3.5" />
                <span>{invoiceAttachment.name}</span>
              </p>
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
            <Button
              type="submit"
              disabled={createExpenseMutation.isPending || uploading}
            >
              {createExpenseMutation.isPending ? (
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
