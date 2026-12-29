"use client";

import * as React from "react";
import {
  type SupportedLocale,
  TrialExtensionFeatureKey,
  TrialExtensionPurchaseIntent,
} from "@eirady/shared";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/features/auth/hooks";
import {
  useLatestTrialExtensionRequest,
  useRequestTrialExtension,
} from "@/features/billing/hooks";
import { localizeApiError } from "@/lib/api/error-messages";
import { cn } from "@/lib/utils";

const ALL_FEATURES = Object.values(TrialExtensionFeatureKey);
const ALL_INTENTS = Object.values(TrialExtensionPurchaseIntent);

export interface TrialExtensionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TrialExtensionDialog({
  open,
  onOpenChange,
}: TrialExtensionDialogProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === "ar";
  const tBill = useTranslations("billing");
  const { data: user } = useCurrentUser();
  const { data: latestRequest } = useLatestTrialExtensionRequest(open);
  const requestMutation = useRequestTrialExtension();

  const [step, setStep] = React.useState<1 | 2>(1);
  const [rating, setRating] = React.useState<number>(0);
  const [hoveredRating, setHoveredRating] = React.useState<number>(0);
  const [favoriteFeatures, setFavoriteFeatures] = React.useState<
    TrialExtensionFeatureKey[]
  >([]);
  const [improvementFeedback, setImprovementFeedback] = React.useState("");
  const [purchaseIntent, setPurchaseIntent] =
    React.useState<TrialExtensionPurchaseIntent | null>(null);
  const [contactPhone, setContactPhone] = React.useState("");
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open && user?.phone && !contactPhone) {
      setContactPhone(user.phone);
    }
    if (!open) {
      setSubmittedRef(null);
      setHoveredRating(0);
      setStep(1);
    }
  }, [open, user?.phone, contactPhone]);

  const isPending =
    latestRequest?.status === "PENDING" || Boolean(submittedRef);
  const activeReference = submittedRef ?? latestRequest?.referenceCode ?? null;
  const quickSuggestions = tBill.raw(
    "trialExtension.quickSuggestions",
  ) as string[];

  const toggleFeature = (key: TrialExtensionFeatureKey) => {
    setFavoriteFeatures((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const appendSuggestion = (suggestion: string) => {
    setImprovementFeedback((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return suggestion;
      if (trimmed.includes(suggestion)) return prev;
      return `${trimmed}، ${suggestion}`;
    });
  };

  const hasRating = rating >= 1 && rating <= 5;
  const canSubmit =
    hasRating &&
    improvementFeedback.trim().length >= 5 &&
    purchaseIntent !== null;
  const displayRating = hoveredRating || rating;
  const isHighIntent =
    purchaseIntent === TrialExtensionPurchaseIntent.YES_READY ||
    purchaseIntent === TrialExtensionPurchaseIntent.HAVE_QUESTIONS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !purchaseIntent) {
      toast.error(tBill("trialExtension.validationError"));
      return;
    }
    try {
      const created = await requestMutation.mutateAsync({
        rating,
        favoriteFeatures,
        improvementFeedback: improvementFeedback.trim(),
        purchaseIntent,
        ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
      });
      setSubmittedRef(created.referenceCode);
      setImprovementFeedback("");
      toast.success(tBill("trialExtension.sentToast"));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader className="space-y-1.5">
          {!isPending ? (
            <div className="mb-1 flex items-center gap-2 pe-6">
              <div className="flex flex-1 gap-1.5">
                <div className="h-1 flex-1 rounded-full bg-brand" />
                <div
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors",
                    step === 2 ? "bg-brand" : "bg-muted",
                  )}
                />
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                {tBill("trialExtension.stepOf", { step, total: 2 })}
              </span>
            </div>
          ) : null}

          <DialogTitle className="font-display text-lg font-bold">
            {tBill("trialExtension.title")}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {tBill("trialExtension.description")}
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs">
              {submittedRef ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <div className="space-y-1">
                <p className="font-semibold text-foreground">
                  {tBill("trialExtension.pendingTitle")}
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  {tBill("trialExtension.pendingDesc")}
                </p>
                {activeReference ? (
                  <Badge
                    variant="outline"
                    className="mt-1 font-mono text-[11px]"
                  >
                    {activeReference}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                {tBill("trialExtension.closeCta")}
              </Button>
            </div>
          </div>
        ) : step === 1 ? (
          <div className="space-y-4 pt-1">
            {/* Value-Exchange Perk Callout */}
            <div className="flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-subtle/40 px-3 py-2.5 text-xs leading-relaxed text-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              <span>{tBill("trialExtension.benefitBanner")}</span>
            </div>

            {/* Step 1A: Star Rating */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                {tBill("trialExtension.ratingLabel")}
              </Label>
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  className="flex items-center gap-1.5"
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= displayRating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onMouseEnter={() => setHoveredRating(value)}
                        onClick={() => setRating(value)}
                        aria-label={`${value} / 5`}
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl border transition-all",
                          active
                            ? "scale-[1.04] border-amber-500/60 bg-amber-500/15 text-amber-500"
                            : "border-border bg-card text-muted-foreground hover:border-foreground/30",
                        )}
                      >
                        <Star
                          className={cn(
                            "h-4.5 w-4.5",
                            active && "fill-current",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
                {displayRating > 0 ? (
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                    {tBill(
                      `trialExtension.ratingLabels.${displayRating}` as "trialExtension.ratingLabels.5",
                    )}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Step 1B: Favorite Features */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                {tBill("trialExtension.featuresLabel")}
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_FEATURES.map((key) => {
                  const selected = favoriteFeatures.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFeature(key)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        selected
                          ? "border-brand bg-brand-subtle text-brand"
                          : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                      )}
                    >
                      {selected ? <Check className="h-3 w-3 shrink-0" /> : null}
                      <span>{tBill(`trialExtension.features.${key}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 1 Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                {tBill("trialExtension.cancelCta")}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!hasRating}
                onClick={() => setStep(2)}
                className="gap-1.5"
              >
                <span>{tBill("trialExtension.nextCta")}</span>
                {isArabic ? (
                  <ArrowLeft className="h-3.5 w-3.5" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-4 pt-1"
          >
            {/* Step 2A: Improvement Feedback + 1-Tap Suggestion Starters */}
            <div className="space-y-2">
              <Label
                htmlFor="trial-ext-improvement"
                className="text-xs font-semibold text-foreground"
              >
                {tBill("trialExtension.improvementLabel")}
              </Label>
              <Textarea
                id="trial-ext-improvement"
                rows={3}
                required
                minLength={5}
                value={improvementFeedback}
                onChange={(e) => setImprovementFeedback(e.target.value)}
                placeholder={tBill("trialExtension.improvementPlaceholder")}
                maxLength={1000}
              />
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  {tBill("trialExtension.quickSuggestionsLabel")}
                </p>
                <div className="flex flex-wrap gap-1">
                  {quickSuggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => appendSuggestion(item)}
                      className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 2B: Purchase Intent */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                {tBill("trialExtension.intentLabel")}
              </Label>
              <div className="grid gap-1.5 sm:grid-cols-3">
                {ALL_INTENTS.map((intent) => {
                  const selected = purchaseIntent === intent;
                  return (
                    <button
                      key={intent}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPurchaseIntent(intent)}
                      className={cn(
                        "rounded-xl border px-2.5 py-2.5 text-center text-xs font-medium leading-snug transition-colors",
                        selected
                          ? "border-brand bg-brand-subtle text-brand ring-1 ring-brand"
                          : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                      )}
                    >
                      {tBill(`trialExtension.intents.${intent}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2C: Optional Phone (highlighted softly for warm leads) */}
            <div className="space-y-1.5">
              <Label
                htmlFor="trial-ext-phone"
                className="text-xs font-medium text-muted-foreground"
              >
                {tBill("trialExtension.phoneLabel")}
              </Label>
              <Input
                id="trial-ext-phone"
                dir="ltr"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder={tBill("trialExtension.phonePlaceholder")}
                maxLength={40}
                className="h-9 text-xs rtl:text-right"
              />
              {isHighIntent ? (
                <p className="text-[11px] font-medium text-brand">
                  {tBill("trialExtension.phoneHighIntentHint")}
                </p>
              ) : null}
            </div>

            {/* Step 2 Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStep(1)}
                className="gap-1.5 text-muted-foreground"
              >
                {isArabic ? (
                  <ArrowRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowLeft className="h-3.5 w-3.5" />
                )}
                <span>{tBill("trialExtension.backCta")}</span>
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={requestMutation.isPending || !canSubmit}
                className="gap-1.5"
              >
                {requestMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{tBill("trialExtension.submitCta")}</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
