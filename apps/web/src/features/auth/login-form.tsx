'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthErrorCode, type SupportedLocale } from '@eirady/shared';
import { Loader2, MailWarning, Send } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { PasswordInput } from '@/components/ui/password-input';
import { useLogin, useResendVerification } from '@/features/auth/hooks';
import { ApiClientError } from '@/lib/api/client';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  requiredEmailSchema,
  requiredPasswordSchema,
} from '@/lib/validations/schemas';

const loginSchema = z.object({
  email: requiredEmailSchema(255),
  password: requiredPasswordSchema,
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const loginMutation = useLogin();
  const resendMutation = useResendVerification();
  const [unverifiedEmail, setUnverifiedEmail] = React.useState<string | null>(
    null,
  );
  const [resendCooldown, setResendCooldown] = React.useState<number>(0);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setUnverifiedEmail(null);
    try {
      await loginMutation.mutateAsync(values);
      router.replace('/dashboard');
      router.refresh();
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === AuthErrorCode.EMAIL_NOT_VERIFIED
      ) {
        setUnverifiedEmail(values.email.trim().toLowerCase());
      }
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleResendFromLogin = async () => {
    if (!unverifiedEmail || resendCooldown > 0) return;
    try {
      const res = await resendMutation.mutateAsync(unverifiedEmail);
      setResendCooldown(res.resendCooldownSeconds);
      toast.success(t('verifyEmail.resendSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-brand to-transparent opacity-80"
      />
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-display text-2xl font-bold tracking-tight">
          {t('loginTitle')}
        </CardTitle>
        <CardDescription>{t('loginSubtitle')}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {unverifiedEmail ? (
            <div
              role="alert"
              className="space-y-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {t('verifyEmail.unverifiedBannerTitle')}
                  </p>
                  <p className="leading-relaxed text-amber-900/85 dark:text-amber-100/80">
                    {t('verifyEmail.unverifiedBannerDesc')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 border-amber-600/30 bg-background/70 text-xs"
                  disabled={resendMutation.isPending || resendCooldown > 0}
                  onClick={() => void handleResendFromLogin()}
                >
                  {resendMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {resendCooldown > 0
                      ? t('verifyEmail.resendCooldown', {
                          seconds: resendCooldown,
                        })
                      : t('verifyEmail.resendFromLogin')}
                  </span>
                </Button>
                <Link
                  href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                  className="text-xs font-semibold text-amber-800 underline-offset-4 hover:underline dark:text-amber-300"
                >
                  {t('verifyEmail.openVerificationPage')}
                </Link>
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="email">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="landlord@example.com"
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <Label htmlFor="password">{t('password')}</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-brand hover:underline"
              >
                {t('forgotPasswordLink')}
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button
            type="submit"
            className="w-full"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            <span>{t('loginButton')}</span>
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t('noAccount')}{' '}
            <Link
              href="/register"
              className="font-semibold text-brand hover:underline"
            >
              {t('createAccountLink')}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
