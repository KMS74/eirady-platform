'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FlaskConical,
  Home,
  Loader2,
  Mail,
  MessageSquareQuote,
  Phone,
  Sparkles,
  Star,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import {
  useDecideTrialExtension,
  useTrialExtensionReview,
} from '@/features/billing/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';

const PRESET_DAYS = [14, 30, 60] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'E';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

function computePreviewEndDate(
  currentTrialEndsAt: string | null,
  days: number,
): string {
  const now = Date.now();
  const existing = currentTrialEndsAt ? Date.parse(currentTrialEndsAt) : 0;
  const baseMs = Number.isFinite(existing) && existing > now ? existing : now;
  const target = new Date(baseMs + days * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

function ReviewExtensionContent() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const tBill = useTranslations('billing');
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const reviewQuery = useTrialExtensionReview(token || null);
  const decideMutation = useDecideTrialExtension();

  const [days, setDays] = React.useState<number>(30);
  const [decisionNote, setDecisionNote] = React.useState('');

  const safeDays = Math.min(90, Math.max(1, Math.round(days || 14)));

  const handleDecision = async (decision: 'APPROVE' | 'DECLINE') => {
    if (!token) return;
    try {
      await decideMutation.mutateAsync({
        token,
        decision,
        ...(decision === 'APPROVE' ? { days: safeDays } : {}),
        ...(decisionNote.trim() ? { decisionNote: decisionNote.trim() } : {}),
      });
      toast.success(
        decision === 'APPROVE'
          ? tBill('trialExtension.review.approvedToast')
          : tBill('trialExtension.review.declinedToast'),
      );
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (!token) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span>{tBill('trialExtension.review.missingTokenTitle')}</span>
          </CardTitle>
          <CardDescription>
            {tBill('trialExtension.review.missingTokenDesc')}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (reviewQuery.isLoading) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{tBill('trialExtension.review.loading')}</span>
        </CardContent>
      </Card>
    );
  }

  if (reviewQuery.isError || !reviewQuery.data) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span>{tBill('trialExtension.review.invalidTitle')}</span>
          </CardTitle>
          <CardDescription>
            {localizeApiError(reviewQuery.error, locale)}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const data = reviewQuery.data;
  const isPending = data.status === 'PENDING' && !data.tokenExpired;
  const previewExpiry = computePreviewEndDate(data.currentTrialEndsAt, safeDays);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Top Brand Navigation Bar */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
        >
          <BrandLogoMark size="sm" />
          <span className="font-display text-base font-bold">
            {isArabic ? 'إيرادي' : 'Eirady'}
          </span>
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {isArabic ? (
            <ArrowRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowLeft className="h-3.5 w-3.5" />
          )}
          <span>{tBill('trialExtension.review.backToApp')}</span>
        </Link>
      </div>

      {/* Main Review Card */}
      <Card className="overflow-hidden border-border/80 shadow-sm">
        {/* Accent bar */}
        <div className="h-1 w-full bg-linear-to-r from-emerald-600 via-emerald-400 to-teal-500" />

        <CardHeader className="space-y-3 border-b border-border/70 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>{tBill('trialExtension.review.badge')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px]">
                {data.referenceCode}
              </Badge>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span dir="ltr">{data.createdAt.slice(0, 10)}</span>
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <CardTitle className="font-display text-xl font-bold tracking-tight">
              {tBill('trialExtension.review.title')}
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed sm:text-sm">
              {tBill('trialExtension.review.subtitle')}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* 1. Landlord Profile Card */}
          <div className="rounded-xl border border-border/80 bg-muted/30 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-display text-sm font-bold text-brand ring-1 ring-brand/25">
                  {getInitials(data.landlordName)}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-base font-bold text-foreground">
                    {data.landlordName}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <a
                      href={`mailto:${data.landlordEmail}`}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span dir="ltr" className="font-mono text-[11px]">
                        {data.landlordEmail}
                      </span>
                    </a>
                    {data.contactPhone ? (
                      <a
                        href={`tel:${data.contactPhone}`}
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span dir="ltr" className="font-mono text-[11px]">
                          {data.contactPhone}
                        </span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Structured KPI Stat Tiles */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/75 bg-card p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{tBill('trialExtension.review.activePropertiesLabel')}</span>
                <Building2 className="h-3.5 w-3.5 text-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-foreground">
                {data.activeProperties}
              </p>
            </div>

            <div className="rounded-xl border border-border/75 bg-card p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{tBill('trialExtension.review.activeUnitsLabel')}</span>
                <Home className="h-3.5 w-3.5 text-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-foreground">
                {data.activeUnits}
              </p>
            </div>

            <div className="rounded-xl border border-border/75 bg-card p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{tBill('trialExtension.review.currentState')}</span>
                <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge variant="brand" className="text-[10px]">
                  {data.currentPlan}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {data.currentStatus}
                </Badge>
              </div>
              {data.currentTrialEndsAt ? (
                <p
                  dir="ltr"
                  className="mt-1.5 font-mono text-[11px] text-muted-foreground"
                >
                  {data.currentTrialEndsAt.slice(0, 10)}
                </p>
              ) : null}
            </div>
          </div>

          {/* 3. Landlord Feedback & Sales Signal */}
          {data.rating ||
          data.purchaseIntent ||
          (data.favoriteFeatures && data.favoriteFeatures.length > 0) ||
          data.improvementFeedback ? (
            <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-brand" />
                  <span>{tBill('trialExtension.review.feedbackHeading')}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {data.rating ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                      <Star className="h-3 w-3 fill-current" />
                      <span>{data.rating}/5</span>
                    </span>
                  ) : null}
                  {data.purchaseIntent ? (
                    <Badge
                      variant={
                        data.purchaseIntent === 'YES_READY'
                          ? 'positive'
                          : data.purchaseIntent === 'HAVE_QUESTIONS'
                            ? 'brand'
                            : 'warning'
                      }
                      className="text-[11px]"
                    >
                      {tBill(`trialExtension.intents.${data.purchaseIntent}`)}
                    </Badge>
                  ) : null}
                </div>
              </div>

              {data.favoriteFeatures && data.favoriteFeatures.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {data.favoriteFeatures.map((feat) => (
                    <Badge
                      key={feat}
                      variant="outline"
                      className="bg-background/70 text-[11px] font-medium"
                    >
                      {tBill(`trialExtension.features.${feat}`)}
                    </Badge>
                  ))}
                </div>
              ) : null}

              {data.improvementFeedback ? (
                <div className="rounded-lg border border-border/70 bg-background/70 p-3">
                  <p className="mb-1 text-[11px] font-semibold text-muted-foreground">
                    {tBill('trialExtension.review.improvementHeading')}
                  </p>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground sm:text-sm">
                    {data.improvementFeedback}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 3b. Additional Landlord Note (legacy / optional) */}
          {data.note ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300">
                <MessageSquareQuote className="h-3.5 w-3.5" />
                <span>{tBill('trialExtension.review.landlordNote')}</span>
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground sm:text-sm">
                {data.note}
              </p>
            </div>
          ) : null}

          {/* 4. Decision Section / Post-Decision Status */}
          {data.status === 'APPROVED' ? (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1">
                  <p className="font-bold text-foreground">
                    {tBill('trialExtension.review.alreadyApprovedTitle', {
                      days: data.grantedDays ?? 14,
                    })}
                  </p>
                  {data.grantedTrialEndsAt ? (
                    <p className="text-xs text-muted-foreground">
                      {tBill('trialExtension.review.newEndDate', {
                        date: data.grantedTrialEndsAt.slice(0, 10),
                      })}
                    </p>
                  ) : null}
                  {data.decisionNote ? (
                    <p className="pt-1 text-xs text-foreground">
                      {data.decisionNote}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : data.status === 'DECLINED' ? (
            <div className="rounded-xl border border-destructive/35 bg-destructive/10 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div className="space-y-1">
                  <p className="font-bold text-foreground">
                    {tBill('trialExtension.review.alreadyDeclinedTitle')}
                  </p>
                  {data.decisionNote ? (
                    <p className="text-xs text-muted-foreground">
                      {data.decisionNote}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : data.tokenExpired ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <p className="font-medium text-foreground">
                  {tBill('trialExtension.review.expiredTitle')}
                </p>
              </div>
            </div>
          ) : isPending ? (
            <div className="space-y-4 rounded-xl border border-border/80 bg-muted/20 p-4 sm:p-5">
              {/* Duration Selector + Live New End Date Preview */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold text-foreground">
                    {tBill('trialExtension.review.durationLabel')}
                  </Label>
                  <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-[11px] font-medium text-brand">
                    {tBill('trialExtension.review.previewNewExpiry', {
                      date: previewExpiry,
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_DAYS.map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      size="sm"
                      variant={days === preset ? 'default' : 'outline'}
                      onClick={() => setDays(preset)}
                      className={cn('min-w-20 text-xs')}
                    >
                      {tBill('trialExtension.review.daysOption', {
                        days: preset,
                      })}
                    </Button>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={1}
                      max={90}
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="h-8 w-20 text-center text-xs tabular-nums"
                      aria-label={tBill('trialExtension.review.customDays')}
                    />
                    <span className="text-xs text-muted-foreground">
                      {tBill('trialExtension.review.daysUnit')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Decision Note */}
              <div className="space-y-1.5">
                <Label htmlFor="decision-note" className="text-xs font-semibold">
                  {tBill('trialExtension.review.decisionNoteLabel')}
                </Label>
                <Textarea
                  id="decision-note"
                  rows={3}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder={tBill(
                    'trialExtension.review.decisionNotePlaceholder',
                  )}
                  maxLength={500}
                />
              </div>

              {/* Action Footer */}
              <div className="flex flex-col-reverse gap-2.5 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={decideMutation.isPending}
                  onClick={() => void handleDecision('DECLINE')}
                  className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  {decideMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  <span>{tBill('trialExtension.review.declineCta')}</span>
                </Button>
                <Button
                  type="button"
                  disabled={decideMutation.isPending}
                  onClick={() => void handleDecision('APPROVE')}
                  className="gap-1.5"
                >
                  {decideMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>
                    {tBill('trialExtension.review.approveCta', {
                      days: safeDays,
                    })}
                  </span>
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ReviewTrialExtensionPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 sm:py-12">
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        }
      >
        <ReviewExtensionContent />
      </React.Suspense>
    </main>
  );
}
