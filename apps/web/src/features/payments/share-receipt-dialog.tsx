'use client';

import * as React from 'react';
import type { PaymentDetailDto, SupportedLocale } from '@eirady/shared';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate } from '@/lib/utils';
import {
  useCreateReceiptShareLink,
  useRevokeReceiptShareLink,
} from './hooks';
import {
  buildPublicReceiptUrl,
  buildWhatsAppReceiptHref,
  buildWhatsAppReceiptSummary,
} from './whatsapp-receipt';

export function ShareReceiptDialog({
  open,
  onOpenChange,
  payment,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: PaymentDetailDto;
}) {
  const tPay = useTranslations('payments');
  const locale = useLocale() as SupportedLocale;
  const createShareMutation = useCreateReceiptShareLink();
  const revokeShareMutation = useRevokeReceiptShareLink();

  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedSummary, setCopiedSummary] = React.useState(false);
  const autoRequestedRef = React.useRef<string | null>(null);

  const isReversed = payment.status === 'REVERSED';
  const isExpired = React.useMemo(() => {
    if (!payment.receiptShareTokenExpiresAt) return false;
    return new Date(payment.receiptShareTokenExpiresAt).getTime() < Date.now();
  }, [payment.receiptShareTokenExpiresAt]);

  const hasActiveLink = Boolean(payment.receiptShareToken && !isExpired);
  const shareUrl = hasActiveLink
    ? buildPublicReceiptUrl(payment.receiptShareToken)
    : null;

  // Automatically ensure an active share link exists when opening for a POSTED payment
  React.useEffect(() => {
    if (!open) {
      autoRequestedRef.current = null;
      return;
    }
    if (isReversed || hasActiveLink) {
      return;
    }
    if (autoRequestedRef.current === payment.id) {
      return;
    }
    autoRequestedRef.current = payment.id;
    void createShareMutation
      .mutateAsync({ paymentId: payment.id, expiresInDays: 90 })
      .catch((error) => {
        toast.error(localizeApiError(error, locale));
      });
  }, [open, isReversed, hasActiveLink, payment.id, createShareMutation, locale]);

  const handleGenerate = async (regenerate = false) => {
    try {
      await createShareMutation.mutateAsync({
        paymentId: payment.id,
        expiresInDays: 90,
        regenerate,
      });
      toast.success(
        regenerate
          ? tPay('share.regeneratedToast')
          : tPay('share.generatedToast'),
      );
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleRevoke = async () => {
    try {
      await revokeShareMutation.mutateAsync(payment.id);
      toast.success(tPay('share.revokedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast.success(tPay('share.copiedLinkToast'));
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error(tPay('share.copyFailed'));
    }
  };

  const handleCopySummary = async () => {
    try {
      const text = buildWhatsAppReceiptSummary(payment, locale, shareUrl);
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      toast.success(tPay('copiedWhatsApp'));
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      toast.error(tPay('share.copyFailed'));
    }
  };

  const handleWhatsAppClick = () => {
    // Refresh receiptSharedAt timestamp in background without blocking the anchor open
    if (!isReversed) {
      createShareMutation.mutate({ paymentId: payment.id });
    }
  };

  const whatsAppHref = React.useMemo(
    () => buildWhatsAppReceiptHref(payment, locale, shareUrl),
    [payment, locale, shareUrl],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4 text-brand" />
            <span>{tPay('share.dialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>{tPay('share.dialogDescription')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isReversed ? (
            <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {tPay('share.reversedBlockedTitle')}
                  </p>
                  <p className="opacity-90">
                    {tPay('share.reversedBlockedDesc')}
                  </p>
                </div>
              </div>
              {hasActiveLink ? (
                <div className="flex items-center justify-end border-t border-destructive/20 pt-2.5">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={revokeShareMutation.isPending}
                    onClick={() => void handleRevoke()}
                  >
                    {revokeShareMutation.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    <span>{tPay('share.revokeLink')}</span>
                  </Button>
                </div>
              ) : null}
            </div>
          ) : createShareMutation.isPending && !shareUrl ? (
            <div className="flex items-center justify-center gap-2.5 rounded-xl border border-border/70 bg-muted/30 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-brand" />
              <span>{tPay('share.generating')}</span>
            </div>
          ) : shareUrl ? (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{tPay('share.linkActive')}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {payment.receiptSharedAt ? (
                    <Badge variant="positive" className="text-[11px] tabular-nums">
                      {tPay('share.lastSharedAt', {
                        date: formatCairoDate(
                          payment.receiptSharedAt.slice(0, 10),
                          locale,
                        ),
                      })}
                    </Badge>
                  ) : null}
                  {payment.receiptShareTokenExpiresAt ? (
                    <Badge variant="neutral" className="text-[11px] tabular-nums">
                      {tPay('share.expiresAt', {
                        date: formatCairoDate(
                          payment.receiptShareTokenExpiresAt.slice(0, 10),
                          locale,
                        ),
                      })}
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  dir="ltr"
                  value={shareUrl}
                  data-testid="receipt-share-link-input"
                  className="h-9 font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5"
                  onClick={() => void handleCopyLink()}
                >
                  {copiedLink ? (
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>
                    {copiedLink
                      ? tPay('receipt.copied')
                      : tPay('share.copyLink')}
                  </span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="size-4" />
                  <span>{tPay('receipt.shareWhatsApp')}</span>
                </a>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1.5 rounded-xl"
                  onClick={() => void handleCopySummary()}
                >
                  {copiedSummary ? (
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>
                    {copiedSummary
                      ? tPay('receipt.copied')
                      : tPay('copyWhatsApp')}
                  </span>
                </Button>

                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-input bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/60"
                >
                  <ExternalLink className="size-3.5" />
                  <span>{tPay('share.previewPublic')}</span>
                </a>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {tPay('share.privacyNote')}
              </p>

              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={createShareMutation.isPending}
                  onClick={() => void handleGenerate(true)}
                  className="gap-1.5 text-xs text-muted-foreground"
                >
                  <RefreshCw
                    className={`size-3.5 ${createShareMutation.isPending ? 'animate-spin' : ''}`}
                  />
                  <span>{tPay('share.regenerateLink')}</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={revokeShareMutation.isPending}
                  onClick={() => void handleRevoke()}
                  className="gap-1.5 text-xs text-destructive hover:text-destructive"
                >
                  {revokeShareMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  <span>{tPay('share.revokeLink')}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-6 text-center">
              <Link2 className="size-7 text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {isExpired
                    ? tPay('share.expiredTitle')
                    : tPay('share.noLinkTitle')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tPay('share.noLinkDesc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={createShareMutation.isPending}
                onClick={() => void handleGenerate(false)}
                className="gap-1.5"
              >
                {createShareMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Link2 className="size-3.5" />
                )}
                <span>{tPay('share.generateLink')}</span>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
