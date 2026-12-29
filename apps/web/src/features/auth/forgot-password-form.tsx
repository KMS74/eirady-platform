'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, CheckCircle2, Info, Loader2, Mail } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForgotPassword } from '@/features/auth/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { requiredEmailSchema } from '@/lib/validations/schemas';

const forgotPasswordSchema = z.object({
  email: requiredEmailSchema(255),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const t = useTranslations('auth.forgotPassword');
  const tAuth = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const forgotMutation = useForgotPassword();
  const [submittedEmail, setSubmittedEmail] = React.useState<string | null>(
    null,
  );
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    try {
      const res = await forgotMutation.mutateAsync(values.email);
      setSubmittedEmail(values.email.trim().toLowerCase());
      setCooldown(res.cooldownSeconds);
      toast.success(t('sentToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-transparent via-brand to-transparent opacity-80"
      />
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-display text-2xl font-bold tracking-tight">
          {t('title')}
        </CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>

      {submittedEmail ? (
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-950 dark:text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-1">
              <p className="font-semibold">{t('sentTitle')}</p>
              <p className="text-xs leading-relaxed opacity-90">
                {t('sentDescription', { email: submittedEmail })}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-muted/30 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
            <p>{t('spamHint')}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={forgotMutation.isPending || cooldown > 0}
            onClick={() => void onSubmit({ email: submittedEmail })}
          >
            {forgotMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            <span>
              {cooldown > 0
                ? t('resendCooldown', { seconds: cooldown })
                : t('resendButton')}
            </span>
          </Button>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">{tAuth('email')}</Label>
              <Input
                id="forgot-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder="landlord@example.com"
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              ) : null}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button
              type="submit"
              className="w-full"
              disabled={forgotMutation.isPending}
            >
              {forgotMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{t('submitButton')}</span>
            </Button>
          </CardFooter>
        </form>
      )}

      <CardFooter className="justify-center border-t border-border/60 pt-4">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          <span>{t('backToLogin')}</span>
        </Link>
      </CardFooter>
    </Card>
  );
}
