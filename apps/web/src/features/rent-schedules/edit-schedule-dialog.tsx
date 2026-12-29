'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { RentScheduleDto, SupportedLocale } from '@eirady/shared';
import { Loader2 } from 'lucide-react';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  auditReasonSchema,
  isoDateSchema,
  moneyAmountSchema,
} from '@/lib/validations/schemas';
import { useUpdateRentSchedule, useVoidRentSchedule } from './hooks';

const editScheduleSchema = z.object({
  dueDate: isoDateSchema,
  amountDue: moneyAmountSchema(),
  notes: z.string().max(2000).optional(),
  reason: auditReasonSchema(500),
});

type EditScheduleValues = z.infer<typeof editScheduleSchema>;

export function EditScheduleDialog({
  open,
  onOpenChange,
  schedule,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: RentScheduleDto | null;
}) {
  const tSched = useTranslations('rentSchedules');
  const tLeases = useTranslations('leases');
  const tApp = useTranslations('app');
  const tCommon = useTranslations('common');
  const tValidation = useTranslations('validation');
  const locale = useLocale() as SupportedLocale;
  const updateMutation = useUpdateRentSchedule();
  const voidMutation = useVoidRentSchedule();
  const [voidReason, setVoidReason] = React.useState('');

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditScheduleValues>({
    resolver: zodResolver(editScheduleSchema),
    defaultValues: {
      dueDate: '',
      amountDue: 0,
      notes: '',
      reason: '',
    },
  });

  React.useEffect(() => {
    if (open && schedule) {
      setVoidReason('');
      reset({
        dueDate: schedule.dueDate,
        amountDue: Number(schedule.amountDue),
        notes: schedule.notes ?? '',
        reason: '',
      });
    }
  }, [open, schedule, reset]);

  if (!schedule) {
    return null;
  }

  const canVoid =
    !schedule.isVoided && Number(schedule.allocatedAmount) === 0;

  const onSubmit = async (values: EditScheduleValues) => {
    try {
      await updateMutation.mutateAsync({
        id: schedule.id,
        payload: {
          dueDate: values.dueDate,
          amountDue: values.amountDue,
          notes: values.notes?.trim() || null,
          reason: values.reason,
        },
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleVoid = async () => {
    if (voidReason.trim().length < 3) {
      toast.error(tValidation('auditReasonMin'));
      return;
    }
    try {
      await voidMutation.mutateAsync({
        id: schedule.id,
        reason: voidReason.trim(),
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tSched('editSchedule')}</DialogTitle>
          <DialogDescription>{tSched('editDescription')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sched-due-date">{tSched('dueDate')}</Label>
              <Controller
                control={control}
                name="dueDate"
                render={({ field }) => (
                  <DatePicker
                    id="sched-due-date"
                    value={field.value}
                    onChange={field.onChange}
                    aria-invalid={Boolean(errors.dueDate)}
                  />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sched-amount">{tSched('amountDue')}</Label>
              <InputGroup>
                <InputGroupInput
                  id="sched-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  placeholder="0.00"
                  aria-invalid={Boolean(errors.amountDue)}
                  className="font-semibold tabular-nums rtl:text-right"
                  {...register('amountDue')}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{tApp('currencyCode')}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              {errors.amountDue ? (
                <p className="text-xs text-destructive">
                  {errors.amountDue.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sched-notes">
              {tCommon('notes')} ({tCommon('optional')})
            </Label>
            <Textarea id="sched-notes" {...register('notes')} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sched-reason">{tLeases('reason')}</Label>
            <Input id="sched-reason" {...register('reason')} />
            {errors.reason ? (
              <p className="text-xs text-destructive">
                {errors.reason.message}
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
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tCommon('save')}</span>
            </Button>
          </DialogFooter>
        </form>

        {canVoid ? (
          <div className="mt-4 space-y-3 border-t border-border pt-4">
            <p className="text-xs font-semibold text-destructive">
              {tSched('voidSchedule')} — {tSched('voidDescription')}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder={tLeases('reason')}
                className="flex-1"
              />
              <Button
                type="button"
                variant="destructive"
                className="shrink-0"
                disabled={voidMutation.isPending}
                onClick={() => void handleVoid()}
              >
                {tSched('voidSchedule')}
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
