'use client';

import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  useDismissOnboarding,
  useOnboardingStatus,
} from '@/features/auth/hooks';
import { useSubscription } from '@/features/billing/hooks';
import { cn } from '@/lib/utils';

export function OnboardingChecklistCard() {
  const t = useTranslations('dashboard.onboarding');
  const { data: onboarding, isLoading } = useOnboardingStatus();
  const { data: subscription } = useSubscription();
  const dismissMutation = useDismissOnboarding();

  if (
    isLoading ||
    !onboarding ||
    onboarding.dismissed ||
    onboarding.allCompleted
  ) {
    return null;
  }

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (onboarding.percentComplete / 100) * circumference;

  const trialDaysLeft =
    subscription?.status === 'TRIALING' && subscription.trialEndsAt
      ? Math.max(
          0,
          Math.ceil(
            (new Date(subscription.trialEndsAt).getTime() - Date.now()) /
              86_400_000,
          ),
        )
      : null;

  return (
    <Card className="relative overflow-hidden border-brand/30 bg-linear-to-br from-brand-subtle/40 via-card to-card">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3 sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-3.5">
          {/* Progress Ring */}
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14">
            <svg className="h-12 w-12 -rotate-90 sm:h-14 sm:w-14" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                className="text-muted/40"
              />
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="text-brand transition-all duration-500"
              />
            </svg>
            <span className="absolute text-[11px] font-bold tabular-nums sm:text-xs">
              {onboarding.percentComplete}%
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="flex items-center gap-1.5 font-display text-base sm:text-lg">
                <Sparkles className="h-4 w-4 text-brand" />
                <span>{t('title')}</span>
              </CardTitle>
              <Badge variant="neutral" className="text-[11px] tabular-nums">
                {t('progress', {
                  completed: onboarding.completedCount,
                  total: onboarding.totalCount,
                })}
              </Badge>
              {trialDaysLeft !== null && trialDaysLeft > 0 ? (
                <Badge
                  variant="brand"
                  className="text-[11px]"
                >
                  {t('trialDaysLeft', { days: trialDaysLeft })}
                </Badge>
              ) : null}
            </div>
            <CardDescription className="text-xs sm:text-sm">
              {t('subtitle')}
            </CardDescription>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={t('dismiss')}
          title={t('dismiss')}
          disabled={dismissMutation.isPending}
          onClick={() => dismissMutation.mutate()}
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {onboarding.steps.map((step) => (
            <Link
              key={step.key}
              href={step.href}
              className={cn(
                'group flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs transition-colors',
                step.completed
                  ? 'border-emerald-500/25 bg-emerald-500/5 text-muted-foreground'
                  : 'border-border/80 bg-background/70 text-foreground hover:border-brand/50 hover:bg-brand-subtle/30',
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                {step.completed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground/60 group-hover:text-brand" />
                )}
                <span
                  className={cn(
                    'truncate font-medium',
                    step.completed && 'line-through',
                  )}
                >
                  {t(`steps.${step.key}`)}
                </span>
              </div>
              {!step.completed ? (
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand rtl:-scale-x-100" />
              ) : null}
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
