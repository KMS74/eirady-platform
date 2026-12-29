'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthErrorCode, type SupportedLocale } from '@eirady/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Mail,
  MailCheck,
  Send,
  ShieldCheck,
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
import { cn } from '@/lib/utils';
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

type EmblemTone = 'brand' | 'success' | 'destructive';

const EMBLEM_STYLES: Record<
  EmblemTone,
  { outer: string; inner: string; topBar: string; glow: string }
> = {
  brand: {
    outer: 'bg-brand/[0.07] ring-1 ring-brand/15',
    inner: 'bg-brand/12 text-brand ring-1 ring-brand/25',
    topBar: 'via-brand opacity-85',
    glow: 'from-brand/[0.09] via-brand/[0.03] to-transparent',
  },
  success: {
    outer: 'bg-emerald-500/[0.08] ring-1 ring-emerald-500/20',
    inner:
      'bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400',
    topBar: 'via-emerald-500 opacity-90',
    glow: 'from-emerald-500/[0.11] via-emerald-500/[0.04] to-transparent',
  },
  destructive: {
    outer: 'bg-destructive/[0.07] ring-1 ring-destructive/15',
    inner: 'bg-destructive/12 text-destructive ring-1 ring-destructive/25',
    topBar: 'via-destructive opacity-85',
    glow: 'from-destructive/[0.08] via-destructive/[0.02] to-transparent',
  },
};

function CardSurfaceAccents({ tone }: { tone: EmblemTone }) {
  const style = EMBLEM_STYLES[tone];
  return (
    <>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-linear-to-r from-transparent to-transparent',
          style.topBar,
        )}
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b',
          style.glow,
        )}
      />
    </>
  );
}

function StatusEmblem({
  tone,
  size = 'lg',
  children,
}: {
  tone: EmblemTone;
  size?: 'md' | 'lg';
  children: React.ReactNode;
}) {
  const style = EMBLEM_STYLES[tone];
  return (
    <div
      className={cn(
        'inline-flex w-fit items-center justify-center rounded-[1.25rem]',
        size === 'lg' ? 'p-2' : 'p-1.5',
        style.outer,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl shadow-xs',
          size === 'lg' ? 'h-12 w-12' : 'h-10 w-10 rounded-xl',
          style.inner,
        )}
      >
        {children}
      </div>
    </div>
  );
}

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
      <Card
        role="status"
        aria-live="polite"
        className="relative overflow-hidden"
      >
        <CardSurfaceAccents tone="brand" />
        <CardContent className="relative flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-8 sm:py-12">
          <StatusEmblem tone="brand">
            <Loader2 className="h-6 w-6 animate-spin" />
          </StatusEmblem>

          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {tVerify('verifyingTitle')}
            </h1>
            <p className="mx-auto max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
              {tVerify('verifyingSubtitle')}
            </p>
          </div>

          <div
            aria-hidden
            className="h-1.5 w-44 overflow-hidden rounded-full bg-brand/12"
          >
            <div className="h-full w-1/2 rounded-full bg-linear-to-r from-brand/60 via-brand to-brand/60 animate-verify-indeterminate" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (outcome.state === 'success') {
    return (
      <Card
        role="status"
        aria-live="polite"
        className="relative overflow-hidden"
      >
        <CardSurfaceAccents tone="success" />
        <CardContent className="relative flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-8 sm:py-11">
          <StatusEmblem tone="success">
            <CheckCircle2 className="h-6 w-6" />
          </StatusEmblem>

          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {tVerify('successTitle')}
            </h1>
            <p className="mx-auto max-w-[36ch] text-sm leading-relaxed text-muted-foreground">
              {tVerify('successSubtitle')}
            </p>
          </div>

          <div className="w-full space-y-3 pt-1">
            <div
              aria-hidden
              className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/15"
            >
              <div className="h-full w-full rounded-full bg-emerald-500 animate-verify-redirect" />
            </div>

            <Button
              type="button"
              className="w-full"
              onClick={() => {
                router.replace('/dashboard');
                router.refresh();
              }}
            >
              <span>{tVerify('goToDashboard')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (outcome.state === 'already_used') {
    return (
      <Card className="relative overflow-hidden">
        <CardSurfaceAccents tone="brand" />
        <CardContent className="relative flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-8 sm:py-11">
          <StatusEmblem tone="brand">
            <ShieldCheck className="h-6 w-6" />
          </StatusEmblem>

          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {tVerify('alreadyUsedTitle')}
            </h1>
            <p className="mx-auto max-w-[36ch] text-sm leading-relaxed text-muted-foreground">
              {tVerify('alreadyUsedSubtitle')}
            </p>
          </div>

          <Button
            render={<Link href="/login" />}
            nativeButton={false}
            className="w-full"
          >
            <span>{tVerify('goToLogin')}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isErrorRecovery =
    outcome.state === 'expired' || outcome.state === 'invalid';
  const tone: EmblemTone = isErrorRecovery ? 'destructive' : 'brand';

  return (
    <Card className="relative overflow-hidden">
      <CardSurfaceAccents tone={tone} />

      <CardHeader className="relative space-y-3 px-6 pt-7 pb-4 sm:px-8 sm:pt-8">
        <StatusEmblem tone={tone} size="md">
          {isErrorRecovery ? (
            <AlertCircle className="h-5 w-5" />
          ) : (
            <MailCheck className="h-5 w-5" />
          )}
        </StatusEmblem>

        <div className="space-y-1.5">
          <CardTitle className="font-display text-xl font-bold tracking-tight sm:text-2xl">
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
        </div>
      </CardHeader>

      <form onSubmit={resendForm.handleSubmit(handleResendSubmit)} noValidate>
        <CardContent className="relative space-y-4 px-6 pb-5 sm:px-8 sm:pb-6">
          {!isErrorRecovery && emailParam ? (
            <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/35">
              <div className="flex items-center gap-3 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand ring-1 ring-brand/20">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {tVerify('sentToLabel')}
                  </p>
                  <p
                    dir="ltr"
                    className="truncate text-sm font-semibold text-foreground text-start"
                  >
                    {emailParam}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-border/60 bg-background/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 shrink-0 text-brand/80" />
                <span className="leading-relaxed">{tVerify('expiresHint')}</span>
              </div>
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
            <div className="flex items-start gap-2 rounded-lg bg-muted/30 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
              <p>{tVerify('spamHint')}</p>
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="relative flex flex-col gap-4 px-6 pb-7 sm:px-8 sm:pb-8">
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

          <div className="flex w-full flex-col items-center gap-2 border-t border-border/60 pt-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>{tVerify('backToSignIn')}</span>
            </Link>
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
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
