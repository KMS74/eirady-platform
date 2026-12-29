'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AttachmentEntityType,
  DEFAULT_ESCALATION_INTERVAL_MONTHS,
  RentEscalationType,
  RentRoundingMode,
  type LeaseDetailDto,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarPlus,
  CalendarRange,
  FilePenLine,
  Info,
  Loader2,
  Lock,
  Paperclip,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useProperties } from '@/features/properties/hooks';
import { useTenants } from '@/features/tenants/hooks';
import { useUnits } from '@/features/units/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';
import {
  dueDaySchema,
  isoDateSchema,
  moneyAmountSchema,
  requiredUuidSchema,
} from '@/lib/validations/schemas';
import { useLeaseDetail, useUpdateLease, type UpdateLeasePayload } from './hooks';
import { LeaseEscalationFields } from './lease-escalation-fields';

const editLeaseSchema = z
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
    notes: z.string().max(3000).optional(),
    reason: z.string().max(1000).optional(),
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

type EditLeaseFormValues = z.infer<typeof editLeaseSchema>;

const EXTEND_PRESETS = [
  { months: 6, labelKey: 'duration6m' as const },
  { months: 12, labelKey: 'duration1y' as const },
  { months: 24, labelKey: 'duration2y' as const },
];

const QUICK_DUE_DAYS = [1, 5, 10, 15, 28, 31] as const;

function addMonthsToIso(isoDate: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay))
    .toISOString()
    .slice(0, 10);
}

function addDaysToIso(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  );
  return dt.toISOString().slice(0, 10);
}

function estimateAddedMonths(oldEndIso: string, newEndIso: string): number {
  if (!oldEndIso || !newEndIso || newEndIso <= oldEndIso) return 0;
  const oldDt = new Date(`${oldEndIso}T00:00:00Z`).getTime();
  const newDt = new Date(`${newEndIso}T00:00:00Z`).getTime();
  const days = Math.round((newDt - oldDt) / 86_400_000);
  return Math.max(1, Math.round(days / 30.4375));
}

export function EditLeaseDialog({
  open,
  onOpenChange,
  leaseId,
  initialLease,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaseId: string | null;
  initialLease?: LeaseDetailDto | null;
}) {
  const tLeases = useTranslations('leases');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const tValidation = useTranslations('validation');
  const locale = useLocale() as SupportedLocale;

  const detailQuery = useLeaseDetail(open && leaseId ? leaseId : '');
  const lease = detailQuery.data ?? (initialLease?.id === leaseId ? initialLease : null);
  const policy = lease?.policy;

  const isFullDraft = policy?.editMode === 'FULL_DRAFT';
  const isFullActive = policy?.editMode === 'FULL_ACTIVE';
  const isExtendOnly = policy?.editMode === 'EXTEND_ONLY';
  const isNotesOnly = policy?.editMode === 'NOTES_ONLY';

  const propertiesQuery = useProperties({
    status: 'ACTIVE',
    limit: 100,
  });
  const tenantsQuery = useTenants({ limit: 100 });
  const updateMutation = useUpdateLease();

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
  } = useForm<EditLeaseFormValues>({
    resolver: zodResolver(editLeaseSchema),
    defaultValues: {
      propertyId: '',
      unitId: '',
      tenantId: '',
      startDate: '',
      endDate: '',
      monthlyRent: 0,
      dueDay: 1,
      securityDeposit: 0,
      escalationType: RentEscalationType.NONE,
      escalationValue: null,
      escalationIntervalMonths: DEFAULT_ESCALATION_INTERVAL_MONTHS,
      escalationRounding: RentRoundingMode.NEAREST_1,
      notes: '',
      reason: '',
    },
  });

  const selectedPropertyId = watch('propertyId');
  const watchedTenantId = watch('tenantId');
  const watchedStartDate = watch('startDate');
  const watchedEndDate = watch('endDate');
  const watchedMonthlyRent = Number(watch('monthlyRent') || 0);
  const watchedDueDay = Number(watch('dueDay') || 1);
  const watchedSecurityDeposit = Number(watch('securityDeposit') || 0);
  const watchedEscalationType = watch(
    'escalationType',
  ) as RentEscalationTypeValue;
  const watchedEscalationValue = watch('escalationValue');
  const watchedEscalationIntervalMonths = Number(
    watch('escalationIntervalMonths') || DEFAULT_ESCALATION_INTERVAL_MONTHS,
  );
  const watchedEscalationRounding = watch(
    'escalationRounding',
  ) as RentRoundingModeValue;
  const watchedReason = watch('reason') ?? '';

  const unitsQuery = useUnits({
    propertyId: isFullDraft && selectedPropertyId ? selectedPropertyId : undefined,
    administrativeStatus: 'ACTIVE',
    limit: 100,
  });

  React.useEffect(() => {
    if (!open || !lease) return;

    setUploadedAttachment(
      lease.contractAttachment
        ? {
            id: lease.contractAttachment.id,
            name: lease.contractAttachment.originalName,
            mimeType: lease.contractAttachment.mimeType,
            sizeBytes: lease.contractAttachment.sizeBytes,
            previewUrl: lease.contractAttachment.downloadUrl ?? undefined,
            downloadUrl: lease.contractAttachment.downloadUrl ?? undefined,
          }
        : null,
    );

    reset({
      propertyId: lease.propertyId,
      unitId: lease.unitId,
      tenantId: lease.tenantId,
      startDate: lease.startDate,
      endDate: lease.endDate,
      monthlyRent: Number(lease.monthlyRent),
      dueDay: lease.dueDay,
      securityDeposit: Number(lease.securityDeposit),
      escalationType: lease.escalationType,
      escalationValue: lease.escalationValue
        ? Number(lease.escalationValue)
        : null,
      escalationIntervalMonths: lease.escalationIntervalMonths,
      escalationRounding: lease.escalationRounding,
      notes: lease.notes ?? '',
      reason: '',
    });
  }, [open, lease, reset]);

  const hasEscalationChanges = React.useMemo(() => {
    if (!lease) return false;
    const currentEscVal = lease.escalationValue
      ? Number(lease.escalationValue).toFixed(2)
      : null;
    const nextEscVal =
      watchedEscalationType === RentEscalationType.NONE ||
      watchedEscalationValue === null
        ? null
        : Number(watchedEscalationValue).toFixed(2);
    return (
      watchedEscalationType !== lease.escalationType ||
      nextEscVal !== currentEscVal ||
      watchedEscalationIntervalMonths !== lease.escalationIntervalMonths ||
      watchedEscalationRounding !== lease.escalationRounding
    );
  }, [
    lease,
    watchedEscalationType,
    watchedEscalationValue,
    watchedEscalationIntervalMonths,
    watchedEscalationRounding,
  ]);

  const hasContractChanges = React.useMemo(() => {
    if (!lease) return false;
    return (
      watchedTenantId !== lease.tenantId ||
      watchedStartDate !== lease.startDate ||
      watchedEndDate !== lease.endDate ||
      watchedMonthlyRent.toFixed(2) !== Number(lease.monthlyRent).toFixed(2) ||
      watchedDueDay !== lease.dueDay ||
      watchedSecurityDeposit.toFixed(2) !==
        Number(lease.securityDeposit).toFixed(2) ||
      hasEscalationChanges
    );
  }, [
    lease,
    watchedTenantId,
    watchedStartDate,
    watchedEndDate,
    watchedMonthlyRent,
    watchedDueDay,
    watchedSecurityDeposit,
    hasEscalationChanges,
  ]);

  const isPureExtension = React.useMemo(() => {
    if (!lease) return false;
    const onlyEndMovedLater =
      watchedEndDate > lease.endDate &&
      watchedTenantId === lease.tenantId &&
      watchedStartDate === lease.startDate &&
      watchedMonthlyRent.toFixed(2) === Number(lease.monthlyRent).toFixed(2) &&
      watchedDueDay === lease.dueDay &&
      watchedSecurityDeposit.toFixed(2) ===
        Number(lease.securityDeposit).toFixed(2) &&
      !hasEscalationChanges;
    return onlyEndMovedLater;
  }, [
    lease,
    watchedTenantId,
    watchedStartDate,
    watchedEndDate,
    watchedMonthlyRent,
    watchedDueDay,
    watchedSecurityDeposit,
    hasEscalationChanges,
  ]);

  const requiresReason =
    Boolean(lease) &&
    lease?.status === 'ACTIVE' &&
    (hasContractChanges || (isExtendOnly && watchedEndDate > lease.endDate));

  const addedMonthsPreview =
    lease && watchedEndDate > lease.endDate
      ? estimateAddedMonths(lease.endDate, watchedEndDate)
      : 0;

  const minDeposit = Number(policy?.minSecurityDeposit ?? 0);

  const onSubmit = async (values: EditLeaseFormValues) => {
    if (!lease || !policy) return;

    if (values.securityDeposit < minDeposit) {
      toast.error(
        tLeases('edit.depositBelowHeld', {
          amount: formatEgp(minDeposit, locale),
        }),
      );
      return;
    }

    if (isExtendOnly && values.endDate < lease.endDate) {
      toast.error(tLeases('edit.endDateMustBeLater'));
      return;
    }

    const trimmedReason = values.reason?.trim() ?? '';
    if (requiresReason && trimmedReason.length < 3) {
      toast.error(tValidation('auditReasonMin'));
      return;
    }

    const payload: UpdateLeasePayload = {
      contractAttachmentId: uploadedAttachment ? uploadedAttachment.id : null,
      notes: values.notes?.trim() ? values.notes.trim() : null,
      ...(trimmedReason.length >= 3 ? { reason: trimmedReason } : {}),
    };

    if (isFullDraft) {
      payload.propertyId = values.propertyId;
      payload.unitId = values.unitId;
      payload.tenantId = values.tenantId;
      payload.startDate = values.startDate;
      payload.endDate = values.endDate;
      payload.monthlyRent = values.monthlyRent;
      payload.dueDay = values.dueDay;
      payload.securityDeposit = values.securityDeposit;
      payload.escalationType = values.escalationType;
      payload.escalationValue =
        values.escalationType === RentEscalationType.NONE
          ? null
          : values.escalationValue;
      payload.escalationIntervalMonths = values.escalationIntervalMonths;
      payload.escalationRounding = values.escalationRounding;
    } else if (isFullActive) {
      if (policy.canChangeTenant) {
        payload.tenantId = values.tenantId;
      }
      payload.startDate = values.startDate;
      payload.endDate = values.endDate;
      payload.monthlyRent = values.monthlyRent;
      payload.dueDay = values.dueDay;
      payload.securityDeposit = values.securityDeposit;
      payload.escalationType = values.escalationType;
      payload.escalationValue =
        values.escalationType === RentEscalationType.NONE
          ? null
          : values.escalationValue;
      payload.escalationIntervalMonths = values.escalationIntervalMonths;
      payload.escalationRounding = values.escalationRounding;
    } else if (isExtendOnly && values.endDate > lease.endDate) {
      payload.endDate = values.endDate;
    }

    try {
      await updateMutation.mutateAsync({
        leaseId: lease.id,
        payload,
      });
      toast.success(
        isPureExtension
          ? tLeases('edit.extendedSuccessToast')
          : tLeases('edit.savedSuccessToast'),
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const properties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];
  const tenants = tenantsQuery.data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
        {/* Sticky Glass Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 bg-white/40 px-5 py-3.5 pe-12 text-start backdrop-blur-md dark:bg-white/[0.03] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/25 bg-brand-subtle text-brand">
              <FilePenLine className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-0.5 text-start">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                  {tLeases('edit.title')}
                </DialogTitle>
                {lease ? <LeaseStatusBadge status={lease.status} /> : null}
              </div>
              <DialogDescription className="text-xs leading-relaxed">
                {lease && policy
                  ? tLeases(`edit.modeDescriptions.${policy.editMode}`)
                  : tLeases('edit.loadingDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {detailQuery.isLoading && !lease ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : !lease || !policy ? (
          <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void detailQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6">
              {/* Policy Banner for EXTEND_ONLY or NOTES_ONLY */}
              {(isExtendOnly || isNotesOnly) && policy.termsLockedReason ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-brand/30 bg-brand-subtle/25 p-3 text-xs">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {isExtendOnly
                        ? tLeases('edit.extendOnlyBannerTitle')
                        : tLeases('edit.notesOnlyBannerTitle')}
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {localizeApiError(
                        new Error(policy.termsLockedReason),
                        locale,
                      )}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* FULL_DRAFT or FULL_ACTIVE: Property / Unit / Tenant */}
              {isFullDraft || isFullActive ? (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5 text-brand" />
                    <span>{tLeases('form.sectionParties')}</span>
                  </div>

                  {isFullDraft ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{tLeases('property')}</Label>
                        <Controller
                          control={control}
                          name="propertyId"
                          render={({ field }) => (
                            <Select
                              items={Object.fromEntries(
                                properties.map((p) => [p.id, p.name]),
                              )}
                              value={field.value || null}
                              onValueChange={(val) => {
                                field.onChange(val ?? '');
                                setValue('unitId', '');
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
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
                      </div>

                      <div className="space-y-1.5">
                        <Label>{tLeases('unit')}</Label>
                        <Controller
                          control={control}
                          name="unitId"
                          render={({ field }) => (
                            <Select
                              items={Object.fromEntries(
                                units.map((u) => [u.id, u.unitNumber]),
                              )}
                              value={field.value || null}
                              onValueChange={(v) => field.onChange(v ?? '')}
                              disabled={!selectedPropertyId}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {units.map((u) => (
                                  <SelectItem key={u.id} value={u.id}>
                                    {u.unitNumber}
                                  </SelectItem>
                                ))}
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
                  ) : (
                    <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-foreground">
                          {lease.propertyName} — {lease.unitNumber}
                        </div>
                        <div className="text-muted-foreground">
                          {tLeases('edit.unitLockedHint')}
                        </div>
                      </div>
                      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label>{tLeases('tenant')}</Label>
                    <Controller
                      control={control}
                      name="tenantId"
                      render={({ field }) => (
                        <Select
                          items={Object.fromEntries(
                            tenants.map((t) => [t.id, t.fullName]),
                          )}
                          value={field.value || null}
                          onValueChange={(v) => field.onChange(v ?? '')}
                          disabled={!policy.canChangeTenant}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {tenants.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.fullName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {!policy.canChangeTenant ? (
                      <p className="text-[11px] text-muted-foreground">
                        {tLeases('edit.tenantLockedHint')}
                      </p>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {/* FULL_DRAFT or FULL_ACTIVE: Dates & Financial Terms */}
              {isFullDraft || isFullActive ? (
                <section className="space-y-4 border-t border-border/70 pt-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <CalendarRange className="h-3.5 w-3.5 text-brand" />
                    <span>{tLeases('form.sectionTerm')}</span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lease-start">
                        {tLeases('startDate')}
                      </Label>
                      <Controller
                        control={control}
                        name="startDate"
                        render={({ field }) => (
                          <DatePicker
                            id="edit-lease-start"
                            value={field.value}
                            onChange={field.onChange}
                            aria-invalid={Boolean(errors.startDate)}
                          />
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lease-end">
                        {tLeases('endDate')}
                      </Label>
                      <Controller
                        control={control}
                        name="endDate"
                        render={({ field }) => (
                          <DatePicker
                            id="edit-lease-end"
                            value={field.value}
                            onChange={field.onChange}
                            min={watchedStartDate || undefined}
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

                  <div className="flex items-center gap-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Banknote className="h-3.5 w-3.5 text-brand" />
                    <span>{tLeases('form.sectionFinancials')}</span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lease-rent">
                        {tLeases('monthlyRent')}
                      </Label>
                      <InputGroup>
                        <InputGroupInput
                          id="edit-lease-rent"
                          type="number"
                          step="0.01"
                          min="0"
                          dir="ltr"
                          className="font-semibold tabular-nums rtl:text-right"
                          {...register('monthlyRent')}
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupText>
                            {tApp('currencyCode')}
                          </InputGroupText>
                        </InputGroupAddon>
                      </InputGroup>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lease-due-day">
                        {tLeases('dueDay')}
                      </Label>
                      <Input
                        id="edit-lease-due-day"
                        type="number"
                        min={1}
                        max={31}
                        dir="ltr"
                        className="tabular-nums rtl:text-right"
                        {...register('dueDay')}
                      />
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {QUICK_DUE_DAYS.map((day) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setValue('dueDay', day, { shouldValidate: true })
                            }
                            className={cn(
                              'rounded-md border px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition-colors',
                              watchedDueDay === day
                                ? 'border-brand bg-brand text-brand-foreground'
                                : 'border-border/70 bg-muted/40 text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {day}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lease-deposit">
                        {tLeases('securityDeposit')}
                      </Label>
                      <InputGroup>
                        <InputGroupInput
                          id="edit-lease-deposit"
                          type="number"
                          step="0.01"
                          min={minDeposit}
                          dir="ltr"
                          className="tabular-nums rtl:text-right"
                          {...register('securityDeposit')}
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupText>
                            {tApp('currencyCode')}
                          </InputGroupText>
                        </InputGroupAddon>
                      </InputGroup>
                      {minDeposit > 0 ? (
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {tLeases('edit.minDepositHint', {
                            amount: formatEgp(minDeposit, locale),
                          })}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Automatic Rent Escalation */}
                  <LeaseEscalationFields
                    idPrefix="edit-lease"
                    escalationType={watchedEscalationType}
                    escalationValue={watchedEscalationValue}
                    escalationIntervalMonths={watchedEscalationIntervalMonths}
                    escalationRounding={watchedEscalationRounding}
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
                    startDate={watchedStartDate}
                    endDate={watchedEndDate}
                    monthlyRent={watchedMonthlyRent}
                    valueError={errors.escalationValue?.message}
                    intervalError={errors.escalationIntervalMonths?.message}
                    disabled={updateMutation.isPending}
                  />

                  {/* Regeneration warning on ACTIVE term correction */}
                  {isFullActive && hasContractChanges && !isPureExtension ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <p className="leading-relaxed text-amber-800 dark:text-amber-200">
                        {tLeases('edit.regenerateWarning', {
                          count: policy.scheduleCount,
                        })}
                      </p>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* EXTEND_ONLY: End Date Renewal Section */}
              {isExtendOnly ? (
                <section className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      <CalendarPlus className="h-4 w-4 text-brand" />
                      <span>{tLeases('edit.extendSectionTitle')}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {tLeases('edit.currentEndDate')}:{' '}
                      <strong className="text-foreground">
                        {formatCairoDate(lease.endDate, locale)}
                      </strong>
                    </span>
                  </div>

                  <div className="space-y-2">
                    <Controller
                      control={control}
                      name="endDate"
                      render={({ field }) => (
                        <DatePicker
                          id="extend-lease-end"
                          value={field.value}
                          onChange={field.onChange}
                          min={lease.endDate}
                          aria-invalid={Boolean(errors.endDate)}
                        />
                      )}
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      {EXTEND_PRESETS.map((preset) => (
                        <Button
                          key={preset.months}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-xs"
                          onClick={() =>
                            setValue(
                              'endDate',
                              addMonthsToIso(lease.endDate, preset.months),
                              { shouldValidate: true },
                            )
                          }
                        >
                          + {tLeases(`form.${preset.labelKey}`)}
                        </Button>
                      ))}
                      {watchedEndDate > lease.endDate ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-muted-foreground"
                          onClick={() =>
                            setValue('endDate', lease.endDate, {
                              shouldValidate: true,
                            })
                          }
                        >
                          {tCommon('clear')}
                        </Button>
                      ) : null}
                    </div>
                    {addedMonthsPreview > 0 ? (
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {tLeases('edit.extendPreview', {
                          count: addedMonthsPreview,
                          date: formatCairoDate(
                            addDaysToIso(lease.endDate, 1),
                            locale,
                          ),
                        })}
                      </p>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {/* Documents & Notes (available in all modes) */}
              <section className="space-y-3 border-t border-border/70 pt-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Paperclip className="h-3.5 w-3.5 text-brand" />
                  <span>{tLeases('form.sectionDocuments')}</span>
                </div>

                <FileAttachmentField
                  id="edit-lease-contract"
                  entityType={AttachmentEntityType.LEASE}
                  label={tLeases('form.contractUploadLabel')}
                  description={tLeases('form.contractUploadHint')}
                  optionalLabel={tCommon('optional')}
                  value={uploadedAttachment}
                  onChange={setUploadedAttachment}
                  onUploadingChange={setUploadingFile}
                  disabled={updateMutation.isPending}
                />

                <div className="space-y-1.5">
                  <Label htmlFor="edit-lease-notes">
                    {tCommon('notes')}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({tCommon('optional')})
                    </span>
                  </Label>
                  <Textarea
                    id="edit-lease-notes"
                    rows={2}
                    className="resize-none"
                    {...register('notes')}
                  />
                </div>
              </section>

              {/* Mandatory Audit Reason when changing ACTIVE terms or extending */}
              {requiresReason ? (
                <div className="space-y-1.5 rounded-xl border border-brand/30 bg-brand-subtle/20 p-3.5">
                  <Label
                    htmlFor="edit-lease-reason"
                    className="text-xs font-semibold text-foreground"
                  >
                    {tLeases('reason')}
                  </Label>
                  <Input
                    id="edit-lease-reason"
                    placeholder={tLeases('edit.reasonPlaceholder')}
                    maxLength={1000}
                    {...register('reason')}
                  />
                </div>
              ) : null}
            </div>

            {/* Sticky Glass Footer */}
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border/70 bg-white/40 px-5 py-3 backdrop-blur-md dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={
                  updateMutation.isPending ||
                  uploadingFile ||
                  (requiresReason && watchedReason.trim().length < 3)
                }
                className="gap-2"
              >
                {updateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{tCommon('save')}</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
