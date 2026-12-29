'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  ExpenseCategory,
  PaymentMethod,
  type SupportedLocale,
} from '@eirady/shared';
import {
  Banknote,
  Building,
  Building2,
  CircleDollarSign,
  Hammer,
  Landmark,
  Loader2,
  Paperclip,
  Receipt,
  ReceiptText,
  Smartphone,
  Sparkles,
  Tag,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  FileAttachmentField,
  type UploadedAttachmentValue,
} from '@/components/ui/file-attachment-field';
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
import { useProperties } from '@/features/properties/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatEgp } from '@/lib/utils';
import {
  isoDateSchema,
  moneyAmountSchema,
  requiredTextSchema,
  requiredUuidSchema,
} from '@/lib/validations/schemas';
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

const CATEGORY_ICONS: Record<
  (typeof CATEGORY_VALUES)[number],
  React.ComponentType<{ className?: string }>
> = {
  [ExpenseCategory.MAINTENANCE]: Wrench,
  [ExpenseCategory.REPAIRS]: Hammer,
  [ExpenseCategory.UTILITIES]: Zap,
  [ExpenseCategory.CLEANING]: Sparkles,
  [ExpenseCategory.PROPERTY_FEES]: Building,
  [ExpenseCategory.TAXES_AND_GOV_FEES]: Landmark,
  [ExpenseCategory.OTHER]: Receipt,
};

const PAYMENT_METHOD_VALUES = [
  PaymentMethod.CASH,
  PaymentMethod.INSTAPAY,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

const PAYMENT_METHOD_ICONS: Record<
  (typeof PAYMENT_METHOD_VALUES)[number],
  React.ComponentType<{ className?: string }>
> = {
  [PaymentMethod.CASH]: Banknote,
  [PaymentMethod.INSTAPAY]: Smartphone,
  [PaymentMethod.BANK_TRANSFER]: Landmark,
  [PaymentMethod.OTHER]: CircleDollarSign,
};

const createExpenseSchema = z.object({
  propertyId: requiredUuidSchema('selectProperty'),
  unitId: z.string().optional(),
  category: z.enum(CATEGORY_VALUES),
  amount: moneyAmountSchema(),
  expenseDate: isoDateSchema,
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
  vendor: z.string().trim().max(160).optional(),
  description: requiredTextSchema(
    3,
    3000,
    'descriptionMin',
    'descriptionRequired',
  ),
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
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const createExpenseMutation = useCreateExpense();

  const [uploading, setUploading] = React.useState(false);
  const [invoiceAttachment, setInvoiceAttachment] =
    React.useState<UploadedAttachmentValue | null>(null);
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
  const enteredAmount = Number(watch('amount') || 0);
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
      <DialogContent className="flex max-h-[90dvh] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-4 py-4 pe-11 backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-5 sm:pe-12">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {tExp('recordExpense')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {tExp('form.subtitle')}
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
            {/* Section 1: Property & Unit Scope */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Building2 className="h-4 w-4 text-brand" />
                <h3>{tExp('form.sectionScope')}</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-property">{tExp('property')}</Label>
                  <Controller
                    control={control}
                    name="propertyId"
                    render={({ field }) => (
                      <Select
                        items={Object.fromEntries(
                          properties.map((p) => [p.id, p.name]),
                        )}
                        value={field.value || null}
                        onValueChange={(v) => field.onChange(v ?? '')}
                      >
                        <SelectTrigger id="exp-property">
                          <SelectValue
                            placeholder={tLeases('selectProperty')}
                          />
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
                        items={{
                          __whole__: tExp('wholeProperty'),
                          ...Object.fromEntries(
                            units.map((u) => [u.id, u.unitNumber]),
                          ),
                        }}
                        disabled={!selectedPropertyId}
                        value={field.value || '__whole__'}
                        onValueChange={(v) => field.onChange(v ?? '__whole__')}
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
            </section>

            {/* Section 2: Expense Category */}
            <section className="space-y-3.5 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Tag className="h-4 w-4 text-brand" />
                <h3>{tExp('form.sectionCategory')}</h3>
              </div>

              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <div
                    role="radiogroup"
                    aria-label={tExp('category')}
                    className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                  >
                    {CATEGORY_VALUES.map((cat) => {
                      const Icon = CATEGORY_ICONS[cat];
                      const isSelected = field.value === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => field.onChange(cat)}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-start text-xs font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                            isSelected
                              ? 'border-brand bg-brand-subtle/40 text-foreground shadow-xs'
                              : 'border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground',
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              isSelected
                                ? 'text-brand'
                                : 'text-muted-foreground',
                            )}
                          />
                          <span className="line-clamp-2 leading-tight">
                            {tExp(`categories.${cat}`)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              />
            </section>

            {/* Section 3: Amount, Date, Payment Method & Description */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Banknote className="h-4 w-4 text-brand" />
                <h3>{tExp('form.sectionDetails')}</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-amount">{tExp('amount')}</Label>
                  <InputGroup className="h-11">
                    <InputGroupInput
                      id="exp-amount"
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.amount)}
                      className="text-base font-semibold tabular-nums rtl:text-right"
                      {...register('amount')}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.amount ? (
                    <p className="text-xs text-destructive">
                      {errors.amount.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="exp-date">{tExp('expenseDate')}</Label>
                  <Controller
                    control={control}
                    name="expenseDate"
                    render={({ field }) => (
                      <DatePicker
                        id="exp-date"
                        value={field.value}
                        onChange={field.onChange}
                        className="h-11"
                        aria-invalid={Boolean(errors.expenseDate)}
                      />
                    )}
                  />
                  {errors.expenseDate ? (
                    <p className="text-xs text-destructive">
                      {errors.expenseDate.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Payment Method Cards */}
              <div className="space-y-2">
                <Label>{tExp('paymentMethod')}</Label>
                <Controller
                  control={control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tExp('paymentMethod')}
                      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                    >
                      {PAYMENT_METHOD_VALUES.map((pm) => {
                        const Icon = PAYMENT_METHOD_ICONS[pm];
                        const isSelected = field.value === pm;
                        return (
                          <button
                            key={pm}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => field.onChange(pm)}
                            className={cn(
                              'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-center text-xs font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                              isSelected
                                ? 'border-brand bg-brand-subtle/40 text-foreground shadow-xs'
                                : 'border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground',
                            )}
                          >
                            <Icon
                              className={cn(
                                'h-4 w-4',
                                isSelected
                                  ? 'text-brand'
                                  : 'text-muted-foreground',
                              )}
                            />
                            <span className="leading-tight">
                              {tLeases(`paymentMethods.${pm}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exp-vendor">
                  {tExp('vendor')}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({tCommon('optional')})
                  </span>
                </Label>
                <Input
                  id="exp-vendor"
                  placeholder={tExp('form.vendorPlaceholder')}
                  {...register('vendor')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exp-desc">{tExp('description')}</Label>
                <Textarea
                  id="exp-desc"
                  rows={2}
                  className="resize-none"
                  placeholder={tExp('form.descriptionPlaceholder')}
                  {...register('description')}
                />
                {errors.description ? (
                  <p className="text-xs text-destructive">
                    {errors.description.message}
                  </p>
                ) : null}
              </div>
            </section>

            {/* Section 4: Invoice / Receipt Attachment */}
            <section className="space-y-3.5 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Paperclip className="h-4 w-4 text-brand" />
                <h3>{tExp('form.sectionAttachment')}</h3>
              </div>

              <FileAttachmentField
                id="exp-invoice"
                entityType={AttachmentEntityType.EXPENSE}
                label={tExp('form.invoiceUploadLabel')}
                description={tExp('form.invoiceUploadHint')}
                optionalLabel={tCommon('optional')}
                value={invoiceAttachment}
                onChange={setInvoiceAttachment}
                onUploadingChange={setUploading}
                disabled={createExpenseMutation.isPending}
              />
            </section>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border/70 bg-white/40 px-4 py-3.5 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div className="text-xs text-muted-foreground empty:hidden sm:block">
              {enteredAmount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/10 px-2.5 py-1 font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                  <ReceiptText className="h-3.5 w-3.5" />
                  <span>- {formatEgp(enteredAmount, locale)}</span>
                </span>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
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
                className="gap-2"
              >
                {createExpenseMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{tExp('form.confirmCta')}</span>
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
