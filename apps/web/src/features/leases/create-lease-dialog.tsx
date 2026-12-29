'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  DEFAULT_ESCALATION_INTERVAL_MONTHS,
  RentEscalationType,
  RentRoundingMode,
  UnitOccupancyStatus,
  applyEscalationMoney,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarRange,
  CheckCircle2,
  FileEdit,
  FileSignature,
  Info,
  Loader2,
  Paperclip,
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
import { useTenants } from '@/features/tenants/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatEgp } from '@/lib/utils';
import {
  dueDaySchema,
  isoDateSchema,
  moneyAmountSchema,
  requiredUuidSchema,
} from '@/lib/validations/schemas';
import { useCreateLease } from './hooks';
import { LeaseEscalationFields } from './lease-escalation-fields';

const createLeaseSchema = z
  .object({
    propertyId: requiredUuidSchema('selectProperty'),
    unitId: requiredUuidSchema('selectUnit'),
    tenantId: requiredUuidSchema('selectTenant'),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    monthlyRent: moneyAmountSchema(),
    dueDay: dueDaySchema,
    securityDeposit: moneyAmountSchema({ allowZero: true }),
    escalationType: z.enum(['NONE', 'PERCENT', 'FIXED_AMOUNT']),
    escalationValue: z.number().nullable(),
    escalationIntervalMonths: z.coerce
      .number()
      .refine((v) => Number.isInteger(v) && v >= 1 && v <= 60, {
        params: { i18nKey: 'escalationIntervalRange' },
      }),
    escalationRounding: z.enum([
      'NONE',
      'NEAREST_1',
      'NEAREST_5',
      'NEAREST_10',
    ]),
    status: z.enum(['ACTIVE', 'DRAFT']),
    notes: z.string().max(3000).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    params: { i18nKey: 'endDateAfterStart' },
    path: ['endDate'],
  })
  .superRefine((data, ctx) => {
    if (data.escalationType === 'NONE') return;
    if (
      data.escalationValue === null ||
      !Number.isFinite(data.escalationValue) ||
      data.escalationValue <= 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { i18nKey: 'escalationValueRequired' },
        path: ['escalationValue'],
      });
      return;
    }
    if (data.escalationType === 'PERCENT' && data.escalationValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { i18nKey: 'escalationPercentRange' },
        path: ['escalationValue'],
      });
    }
  });

type CreateLeaseFormValues = z.infer<typeof createLeaseSchema>;

const DURATION_PRESETS = [
  { months: 6, labelKey: 'duration6m' as const },
  { months: 12, labelKey: 'duration1y' as const },
  { months: 24, labelKey: 'duration2y' as const },
  { months: 36, labelKey: 'duration3y' as const },
];

const QUICK_DUE_DAYS = [1, 5, 10, 15, 28, 31] as const;

function addMonthsMinusOneDay(isoStart: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStart);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(day, maxDayInTargetMonth);

  const endDate = new Date(
    Date.UTC(targetYear, normalizedMonth, clampedDay - 1),
  );
  return endDate.toISOString().slice(0, 10);
}

function estimateTermMonths(isoStart: string, isoEnd: string): number | null {
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStart);
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoEnd);
  if (!startMatch || !endMatch || isoEnd < isoStart) {
    return null;
  }
  const startUtc = Date.UTC(
    Number(startMatch[1]),
    Number(startMatch[2]) - 1,
    Number(startMatch[3]),
  );
  const endUtc = Date.UTC(
    Number(endMatch[1]),
    Number(endMatch[2]) - 1,
    Number(endMatch[3]),
  );
  const days = Math.round((endUtc - startUtc) / 86_400_000) + 1;
  if (days <= 0) return null;
  return Math.max(1, Math.round(days / 30.4375));
}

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
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const tenantsQuery = useTenants({ limit: 100 });
  const createLeaseMutation = useCreateLease();

  const [uploadingFile, setUploadingFile] = React.useState(false);
  const [uploadedAttachment, setUploadedAttachment] =
    React.useState<UploadedAttachmentValue | null>(null);

  const {
    register,
    control,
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
      escalationType: RentEscalationType.NONE,
      escalationValue: null,
      escalationIntervalMonths: DEFAULT_ESCALATION_INTERVAL_MONTHS,
      escalationRounding: RentRoundingMode.NEAREST_1,
      status: 'ACTIVE',
      notes: '',
    },
  });

  const selectedPropertyId = watch('propertyId');
  const selectedUnitId = watch('unitId');
  const startDate = watch('startDate');
  const endDate = watch('endDate');
  const monthlyRent = Number(watch('monthlyRent') || 0);
  const dueDay = Number(watch('dueDay') || 1);
  const securityDeposit = Number(watch('securityDeposit') || 0);
  const escalationType = watch('escalationType') as RentEscalationTypeValue;
  const escalationValue = watch('escalationValue');
  const escalationIntervalMonths = Number(
    watch('escalationIntervalMonths') || DEFAULT_ESCALATION_INTERVAL_MONTHS,
  );
  const escalationRounding = watch(
    'escalationRounding',
  ) as RentRoundingModeValue;
  const initialStatus = watch('status');

  const unitsQuery = useUnits({
    propertyId: selectedPropertyId || undefined,
    limit: 100,
  });

  React.useEffect(() => {
    if (open) {
      const today = new Date().toISOString().slice(0, 10);
      setUploadedAttachment(null);
      reset({
        propertyId: propertiesQuery.data?.data[0]?.id ?? '',
        unitId: '',
        tenantId: tenantsQuery.data?.data[0]?.id ?? '',
        startDate: today,
        endDate: addMonthsMinusOneDay(today, 12),
        monthlyRent: 0,
        dueDay: 1,
        securityDeposit: 0,
        escalationType: RentEscalationType.NONE,
        escalationValue: null,
        escalationIntervalMonths: DEFAULT_ESCALATION_INTERVAL_MONTHS,
        escalationRounding: RentRoundingMode.NEAREST_1,
        status: 'ACTIVE',
        notes: '',
      });
    }
  }, [open, propertiesQuery.data, tenantsQuery.data, reset]);

  React.useEffect(() => {
    setValue('unitId', '');
  }, [selectedPropertyId, setValue]);

  const onSubmit = async (values: CreateLeaseFormValues) => {
    try {
      const created = await createLeaseMutation.mutateAsync({
        ...values,
        escalationValue:
          values.escalationType === RentEscalationType.NONE
            ? null
            : values.escalationValue,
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

  const selectedUnit = units.find((u) => u.id === selectedUnitId);
  const termMonths = estimateTermMonths(startDate, endDate);
  const estimatedContractValue = React.useMemo(() => {
    if (!termMonths || monthlyRent <= 0) return null;
    if (
      escalationType === RentEscalationType.NONE ||
      !escalationValue ||
      escalationValue <= 0 ||
      (escalationType === RentEscalationType.PERCENT && escalationValue > 100) ||
      !Number.isInteger(escalationIntervalMonths) ||
      escalationIntervalMonths < 1
    ) {
      return termMonths * monthlyRent;
    }
    let total = 0;
    const rule = {
      type: escalationType,
      value: escalationValue,
      intervalMonths: escalationIntervalMonths,
      rounding: escalationRounding,
    };
    for (let k = 0; k < termMonths; k += 1) {
      const step = Math.floor(k / escalationIntervalMonths);
      total += Number(applyEscalationMoney(monthlyRent, step, rule));
    }
    return total;
  }, [
    termMonths,
    monthlyRent,
    escalationType,
    escalationValue,
    escalationIntervalMonths,
    escalationRounding,
  ]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-4 py-4 pe-11 backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-5 sm:pe-12">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand-subtle text-brand">
              <FileSignature className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold tracking-tight">
                {tLeases('addLease')}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {tLeases('form.subtitle')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable Body */}
          <div className="dialog-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            {/* Section 1: Property, Unit & Tenant */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Building2 className="h-4 w-4 text-brand" />
                <h3>{tLeases('form.sectionParties')}</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lease-property">{tLeases('property')}</Label>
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
                        <SelectTrigger id="lease-property">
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
                  <Label htmlFor="lease-unit">{tLeases('unit')}</Label>
                  <Controller
                    control={control}
                    name="unitId"
                    render={({ field }) => (
                      <Select
                        items={Object.fromEntries(
                          units.map((u) => [
                            u.id,
                            `${u.unitNumber} (${tUnits(`occupancyStatuses.${u.occupancyStatus}`)})`,
                          ]),
                        )}
                        disabled={!selectedPropertyId}
                        value={field.value || null}
                        onValueChange={(v) => field.onChange(v ?? '')}
                      >
                        <SelectTrigger id="lease-unit">
                          <SelectValue placeholder={tLeases('selectUnit')} />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map((u) => {
                            const isOccupied =
                              u.occupancyStatus === UnitOccupancyStatus.OCCUPIED;
                            return (
                              <SelectItem key={u.id} value={u.id}>
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={cn(
                                      'h-2 w-2 rounded-full',
                                      isOccupied
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500',
                                    )}
                                  />
                                  <span className="font-medium">
                                    {u.unitNumber}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    (
                                    {tUnits(
                                      `occupancyStatuses.${u.occupancyStatus}`,
                                    )}
                                    )
                                  </span>
                                </span>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.unitId ? (
                    <p className="text-xs text-destructive">
                      {errors.unitId.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {selectedUnit?.occupancyStatus === UnitOccupancyStatus.OCCUPIED ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{tLeases('form.occupiedUnitHint')}</span>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="lease-tenant">{tLeases('tenant')}</Label>
                <Controller
                  control={control}
                  name="tenantId"
                  render={({ field }) => (
                    <Select
                      items={Object.fromEntries(
                        tenants.map((tenant) => [tenant.id, tenant.fullName]),
                      )}
                      value={field.value || null}
                      onValueChange={(v) => field.onChange(v ?? '')}
                    >
                      <SelectTrigger id="lease-tenant">
                        <SelectValue placeholder={tLeases('selectTenant')} />
                      </SelectTrigger>
                      <SelectContent>
                        {tenants.map((tenant) => (
                          <SelectItem key={tenant.id} value={tenant.id}>
                            <span className="inline-flex items-center gap-2">
                              <span className="font-medium">
                                {tenant.fullName}
                              </span>
                              <span
                                dir="ltr"
                                className="text-xs text-muted-foreground tabular-nums"
                              >
                                {tenant.phone}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.tenantId ? (
                  <p className="text-xs text-destructive">
                    {errors.tenantId.message}
                  </p>
                ) : null}
              </div>
            </section>

            {/* Section 2: Contract Term */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarRange className="h-4 w-4 text-brand" />
                  <h3>{tLeases('form.sectionTerm')}</h3>
                  {termMonths ? (
                    <span className="rounded-md bg-brand-subtle px-2 py-0.5 text-xs font-medium text-brand tabular-nums">
                      {tLeases('form.termLengthMonths', { count: termMonths })}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    {tLeases('form.quickDuration')}:
                  </span>
                  {DURATION_PRESETS.map((preset) => {
                    const computedEnd = addMonthsMinusOneDay(
                      startDate,
                      preset.months,
                    );
                    const isSelected = Boolean(
                      computedEnd && endDate === computedEnd,
                    );
                    return (
                      <button
                        key={preset.months}
                        type="button"
                        onClick={() => {
                          if (computedEnd) {
                            setValue('endDate', computedEnd, {
                              shouldValidate: true,
                              shouldDirty: true,
                            });
                          }
                        }}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                          isSelected
                            ? 'border-brand bg-brand text-brand-foreground'
                            : 'border-border bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                        )}
                      >
                        {tLeases(`form.${preset.labelKey}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lease-start">{tLeases('startDate')}</Label>
                  <Controller
                    control={control}
                    name="startDate"
                    render={({ field }) => (
                      <DatePicker
                        id="lease-start"
                        value={field.value}
                        onChange={field.onChange}
                        aria-invalid={Boolean(errors.startDate)}
                      />
                    )}
                  />
                  {errors.startDate ? (
                    <p className="text-xs text-destructive">
                      {errors.startDate.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lease-end">{tLeases('endDate')}</Label>
                  <Controller
                    control={control}
                    name="endDate"
                    render={({ field }) => (
                      <DatePicker
                        id="lease-end"
                        value={field.value}
                        onChange={field.onChange}
                        min={startDate || undefined}
                        aria-invalid={Boolean(errors.endDate)}
                      />
                    )}
                  />
                  {errors.endDate ? (
                    <p className="text-xs text-destructive">
                      {errors.endDate.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Section 3: Financial Terms & Initial Status */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Banknote className="h-4 w-4 text-brand" />
                <h3>{tLeases('form.sectionFinancials')}</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lease-rent">{tLeases('monthlyRent')}</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="lease-rent"
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.monthlyRent)}
                      className="font-semibold tabular-nums rtl:text-right"
                      {...register('monthlyRent')}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.monthlyRent ? (
                    <p className="text-xs text-destructive">
                      {errors.monthlyRent.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lease-deposit">
                    {tLeases('securityDeposit')}
                  </Label>
                  <InputGroup>
                    <InputGroupInput
                      id="lease-deposit"
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.securityDeposit)}
                      className="tabular-nums rtl:text-right"
                      {...register('securityDeposit')}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.securityDeposit ? (
                    <p className="text-xs text-destructive">
                      {errors.securityDeposit.message}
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
                    className="tabular-nums"
                    {...register('dueDay')}
                  />
                  {errors.dueDay ? (
                    <p className="text-xs text-destructive">
                      {errors.dueDay.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Quick Due Day chips + month-end hint */}
              <div className="flex flex-col gap-2 rounded-lg bg-muted/35 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <span>{tLeases('dueDayHint')}</span>
                </p>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  {QUICK_DUE_DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setValue('dueDay', day, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      className={cn(
                        'h-6 min-w-[28px] rounded border px-1.5 text-xs font-medium tabular-nums transition-colors',
                        dueDay === day
                          ? 'border-brand bg-brand text-brand-foreground'
                          : 'border-border bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                      )}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automatic Rent Escalation */}
              <LeaseEscalationFields
                idPrefix="create-lease"
                escalationType={escalationType}
                escalationValue={escalationValue}
                escalationIntervalMonths={escalationIntervalMonths}
                escalationRounding={escalationRounding}
                onTypeChange={(val) =>
                  setValue('escalationType', val, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onValueChange={(val) =>
                  setValue('escalationValue', val, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onIntervalChange={(val) =>
                  setValue('escalationIntervalMonths', val, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onRoundingChange={(val) =>
                  setValue('escalationRounding', val, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                startDate={startDate}
                endDate={endDate}
                monthlyRent={monthlyRent}
                valueError={errors.escalationValue?.message}
                intervalError={errors.escalationIntervalMonths?.message}
                disabled={createLeaseMutation.isPending}
              />

              {/* Initial Status Radio Cards */}
              <div className="space-y-2">
                <Label>{tLeases('initialStatus')}</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label={tLeases('initialStatus')}
                      className="grid gap-3 sm:grid-cols-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={field.value === 'ACTIVE'}
                        onClick={() => field.onChange('ACTIVE')}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3.5 text-start transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                          field.value === 'ACTIVE'
                            ? 'border-brand bg-brand-subtle/35 shadow-xs'
                            : 'border-border bg-card hover:border-brand/40',
                        )}
                      >
                        <div
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            field.value === 'ACTIVE'
                              ? 'bg-brand text-brand-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold text-foreground">
                            {tLeases('statuses.ACTIVE')}
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {tLeases('form.activeDesc')}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={field.value === 'DRAFT'}
                        onClick={() => field.onChange('DRAFT')}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3.5 text-start transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                          field.value === 'DRAFT'
                            ? 'border-brand bg-brand-subtle/35 shadow-xs'
                            : 'border-border bg-card hover:border-brand/40',
                        )}
                      >
                        <div
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            field.value === 'DRAFT'
                              ? 'bg-brand text-brand-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <FileEdit className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold text-foreground">
                            {tLeases('statuses.DRAFT')}
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {tLeases('form.draftDesc')}
                          </p>
                        </div>
                      </button>
                    </div>
                  )}
                />
              </div>
            </section>

            {/* Section 4: Signed Contract & Notes */}
            <section className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Paperclip className="h-4 w-4 text-brand" />
                <h3>{tLeases('form.sectionDocuments')}</h3>
              </div>

              <FileAttachmentField
                id="lease-contract"
                entityType={AttachmentEntityType.LEASE}
                label={tLeases('form.contractUploadLabel')}
                description={tLeases('form.contractUploadHint')}
                optionalLabel={tCommon('optional')}
                value={uploadedAttachment}
                onChange={setUploadedAttachment}
                onUploadingChange={setUploadingFile}
                disabled={createLeaseMutation.isPending}
              />

              <div className="space-y-1.5">
                <Label htmlFor="lease-notes">
                  {tCommon('notes')}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({tCommon('optional')})
                  </span>
                </Label>
                <Textarea
                  id="lease-notes"
                  rows={2}
                  className="resize-none"
                  {...register('notes')}
                />
              </div>
            </section>
          </div>

          {/* Live Financial Summary Strip (when rent & dates valid) */}
          {estimatedContractValue !== null && termMonths ? (
            <div className="shrink-0 border-t border-border/80 bg-muted/40 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <div>
                    <span className="text-muted-foreground">
                      {tLeases('form.summaryTerm')}:{' '}
                    </span>
                    <strong className="font-semibold text-foreground tabular-nums">
                      {tLeases('form.termLengthMonths', { count: termMonths })}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {tLeases('form.summaryMonthly')}:{' '}
                    </span>
                    <strong className="font-semibold text-foreground tabular-nums">
                      {formatEgp(monthlyRent, locale)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {tLeases('form.summaryEstimatedTotal')}:{' '}
                    </span>
                    <strong className="font-semibold text-brand tabular-nums">
                      {formatEgp(estimatedContractValue, locale)}
                    </strong>
                  </div>
                </div>
                {securityDeposit > 0 ? (
                  <span className="text-[11px] text-muted-foreground">
                    {tLeases('form.summaryDepositNote')} (
                    <span className="font-medium text-foreground tabular-nums">
                      {formatEgp(securityDeposit, locale)}
                    </span>
                    )
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-white/40 px-4 py-3.5 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-4">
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
              className="gap-2"
            >
              {createLeaseMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>
                {initialStatus === 'ACTIVE'
                  ? tLeases('form.createActiveCta')
                  : tLeases('form.saveDraftCta')}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
