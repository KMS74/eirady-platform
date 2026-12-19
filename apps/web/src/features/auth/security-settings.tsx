'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale } from '@pms/shared';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useChangePassword } from '@/features/auth/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  newPasswordSchema,
  requiredPasswordSchema,
} from '@/lib/validations/schemas';

const passwordSchema = z
  .object({
    currentPassword: requiredPasswordSchema,
    newPassword: newPasswordSchema,
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    params: { i18nKey: 'newPasswordMustDiffer' },
    path: ['newPassword'],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export function SecuritySettings() {
  const tSettings = useTranslations('settings');
  const locale = useLocale() as SupportedLocale;
  const changePasswordMutation = useChangePassword();

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
    },
  });

  const onChangePassword = async (values: PasswordFormValues) => {
    try {
      await changePasswordMutation.mutateAsync(values);
      passwordForm.reset();
      toast.success(tSettings('passwordSaved'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <ShieldCheck className="h-5 w-5 text-brand" />
          <span>{tSettings('securitySection')}</span>
        </CardTitle>
        <CardDescription>{tSettings('securityHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={passwordForm.handleSubmit(onChangePassword)}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">
              {tSettings('currentPassword')}
            </Label>
            <Input
              id="currentPassword"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              {...passwordForm.register('currentPassword')}
            />
            {passwordForm.formState.errors.currentPassword ? (
              <p className="text-xs text-destructive">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newPassword">{tSettings('newPassword')}</Label>
            <Input
              id="newPassword"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              {...passwordForm.register('newPassword')}
            />
            {passwordForm.formState.errors.newPassword ? (
              <p className="text-xs text-destructive">
                {passwordForm.formState.errors.newPassword.message}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end pt-2 sm:col-span-2">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={changePasswordMutation.isPending}
            >
              {changePasswordMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{tSettings('updatePassword')}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
