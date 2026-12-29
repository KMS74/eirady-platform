'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale } from '@eirady/shared';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { useResetPassword } from '@/features/auth/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { newPasswordSchema } from '@/lib/validations/schemas';

const resetPasswordSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm() {
  const t = useTranslations('auth.resetPassword');
  const locale = useLocale() as SupportedLocale;
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const resetMutation = useResetPassword();
  const [completed, setCompleted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!token) return;
    try {
      await resetMutation.mutateAsync({
        token,
        newPassword: values.newPassword,
      });
      setCompleted(true);
      toast.success(t('successToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (!token) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>{t('missingTokenTitle')}</span>
          </CardTitle>
          <CardDescription>{t('missingTokenSubtitle')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button
            render={<Link href="/forgot-password" />}
            nativeButton={false}
            className="w-full"
          >
            {t('requestNewLink')}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (completed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <span>{t('successTitle')}</span>
          </CardTitle>
          <CardDescription>{t('successSubtitle')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button
            render={<Link href="/login" />}
            nativeButton={false}
            className="w-full"
          >
            {t('signInNow')}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-brand to-transparent opacity-80"
      />
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-display text-2xl font-bold tracking-tight">
          {t('title')}
        </CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-new-password">{t('newPassword')}</Label>
            <PasswordInput
              id="reset-new-password"
              autoComplete="new-password"
              {...register('newPassword')}
            />
            {errors.newPassword ? (
              <p className="text-xs text-destructive">
                {errors.newPassword.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm-password">
              {t('confirmPassword')}
            </Label>
            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-xs text-destructive">
                {t('passwordsMismatch')}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="w-full"
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            <span>{t('submitButton')}</span>
          </Button>
          <Link
            href="/forgot-password"
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {t('requestNewLink')}
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
