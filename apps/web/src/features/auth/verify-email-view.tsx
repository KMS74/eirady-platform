'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthErrorCode, type SupportedLocale } from '@pms/shared';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  MailCheck,
  Send,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { useResendVerification, useVerifyEmail } from '@/features/auth/hooks';
import { ApiClientError } from '@/lib/api/client';
import { localizeApiError } from '@/lib/api/error-messages';
import { requiredEmailSchema } from '@/lib/validations/schemas';

const resendSchema = z.object({
  email: requiredEmailSchema(255),
});

type ResendFormValues = z.infer<typeof resendSchema>;

type VerifyOutcome =
  | { state: 'idle' }
  | { state: 'verifying' }
  | { state: 'success' }
  | { state: 'already_used' }
  | { state: 'expired' }
  | { state: 'invalid' };

export function VerifyEmailView() {
  const t = useTranslations('auth');
  const tVerify = useTranslations('auth.verifyEmail');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const searchParams = useSearchParams();

  const tokenParam = searchParams.get('token')?.trim() ?? '';
  const emailParam = searchParams.get('email')?.trim() ?? '';
  const sentParam = searchParams.get('sent') === '1';
  const cooldownParam = Number(searchParams.get('cooldown') ?? '0');

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  const [outcome, setOutcome] = React.useState<VerifyOutcome>(() =>
    tokenParam ? { state: 'verifying' } : { state: 'idle' },
  );
  const [cooldown, setCooldown] = React.useState<number>(() =>
    sentParam && Number.isFinite(cooldownParam) && cooldownParam > 0
      ? Math.min(cooldownParam, 300)
      : sentParam
        ? 60
        : 0,
  );

  const resendForm = useForm<ResendFormValues>({
    resolver: zodResolver(resendSchema),
    defaultValues: {
      email: emailParam,
    },
  });

  React.useEffect(() => {
    if (emailParam) {
      resendForm.setValue('email', emailParam);
    }
  }, [emailParam, resendForm]);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const interval = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [cooldown]);

  React.useEffect(() => {
    if (!tokenParam) {
      setOutcome({ state: 'idle' });
      return;
    }

    let cancelled = false;
    setOutcome({ state: 'verifying' });

    void verifyMutation
      .mutateAsync(tokenParam)
      .then(() => {
        if (cancelled) return;
        setOutcome({ state: 'success' });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiClientError) {
          if (error.code === AuthErrorCode.VERIFICATION_TOKEN_ALREADY_USED) {
            setOutcome({ state: 'already_used' });
            return;
          }
          if (error.code === AuthErrorCode.VERIFICATION_TOKEN_EXPIRED) {
            setOutcome({ state: 'expired' });
            return;
          }
        }
        setOutcome({ state: 'invalid' });
      });

    return () => {
      cancelled = true;
    };
    // Trigger once per token change; verifyMutation.mutateAsync is stable via useMutation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenParam]);

  React.useEffect(() => {
    if (outcome.state !== 'success') return;
    const timer = window.setTimeout(() => {
      router.replace('/dashboard');
      router.refresh();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [outcome.state, router]);

  const handleResendSubmit = async (values: ResendFormValues) => {
    if (cooldown > 0) return;
    try {
      const res = await resendMutation.mutateAsync(values.email);
      setCooldown(res.resendCooldownSeconds);
      toast.success(tVerify('resendSuccess'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (outcome.state === 'verifying') {
    return (
      <Card className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-80"
        />
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/12 text-brand ring-1 ring-brand/25">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold tracking-tight">
              {tVerify('verifyingTitle')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {tVerify('verifyingSubtitle')}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (outcome.state === 'success') {
    return (
      <Card className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-90"
        />
        <CardContent className="flex flex-col items-center gap-5 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {tVerify('successTitle')}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {tVerify('successSubtitle')}
            </p>
          </div>
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              router.replace('/dashboard');
              router.refresh();
            }}
          >
            {tVerify('goToDashboard')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (outcome.state === 'already_used') {
    return (
      <Card className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-80"
        />
        <CardContent className="flex flex-col items-center gap-5 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/12 text-brand ring-1 ring-brand/25">
            <Info className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {tVerify('alreadyUsedTitle')}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {tVerify('alreadyUsedSubtitle')}
            </p>
          </div>
          <Button asChild className="w-full">
            <Link href="/login">{tVerify('goToLogin')}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isErrorRecovery =
    outcome.state === 'expired' || outcome.state === 'invalid';

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-80"
      />
      <CardHeader className="space-y-2">
        <div
          className={
            isErrorRecovery
              ? 'flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/12 text-destructive ring-1 ring-destructive/25'
              : 'flex h-11 w-11 items-center justify-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/25'
          }
        >
          {isErrorRecovery ? (
            <AlertCircle className="h-5 w-5" />
          ) : (
            <MailCheck className="h-5 w-5" />
          )}
        </div>
        <CardTitle className="font-display text-2xl font-bold tracking-tight">
          {outcome.state === 'expired'
            ? tVerify('expiredTitle')
            : outcome.state === 'invalid'
              ? tVerify('invalidTitle')
              : tVerify('pendingTitle')}
        </CardTitle>
        <CardDescription className="leading-relaxed">
          {outcome.state === 'expired'
            ? tVerify('expiredSubtitle')
            : outcome.state === 'invalid'
              ? tVerify('invalidSubtitle')
              : tVerify('pendingSubtitle')}
        </CardDescription>
      </CardHeader>

      <form onSubmit={resendForm.handleSubmit(handleResendSubmit)} noValidate>
        <CardContent className="space-y-4">
          {!isErrorRecovery && emailParam ? (
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/40 p-3.5 text-sm">
              <p className="text-xs font-medium text-muted-foreground">
                {tVerify('sentToLabel')}
              </p>
              <p
                dir="ltr"
                className="truncate font-semibold text-foreground text-start"
              >
                {emailParam}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {tVerify('expiresHint')}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="verify-resend-email">
                {tVerify('emailLabel')}
              </Label>
              <Input
                id="verify-resend-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder="landlord@example.com"
                {...resendForm.register('email')}
              />
              {resendForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {resendForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
          )}

          {!isErrorRecovery ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {tVerify('spamHint')}
            </p>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            variant={isErrorRecovery ? 'default' : 'outline'}
            className="w-full"
            disabled={resendMutation.isPending || cooldown > 0}
          >
            {resendMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>
              {cooldown > 0
                ? tVerify('resendCooldown', { seconds: cooldown })
                : tVerify('resendButton')}
            </span>
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              {tVerify('backToSignIn')}
            </Link>
          </p>
          {isErrorRecovery ? (
            <p className="text-center text-xs text-muted-foreground">
              {t('noAccount')}{' '}
              <Link
                href="/register"
                className="font-semibold text-brand hover:underline"
              >
                {t('createAccountLink')}
              </Link>
            </p>
          ) : null}
        </CardFooter>
      </form>
    </Card>
  );
}
