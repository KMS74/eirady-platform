'use client';

import * as React from 'react';
import {
  InspectionType,
  type SupportedLocale,
  type UnitInspectionDetailDto,
} from '@eirady/shared';
import {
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
  useCreateInspectionShareLink,
  useRevokeInspectionShareLink,
} from './hooks';

function normalizeEgyptPhoneForWhatsApp(raw: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 11) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `2${digits}`;
  return digits;
}

export function ShareInspectionDialog({
  open,
  onOpenChange,
  inspection,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inspection: UnitInspectionDetailDto;
}) {
  const t = useTranslations('inspections');
  const locale = useLocale() as SupportedLocale;
  const createShareMutation = useCreateInspectionShareLink();
  const revokeShareMutation = useRevokeInspectionShareLink();
  const [copied, setCopied] = React.useState(false);

  const shareUrl = React.useMemo(() => {
    if (!inspection.shareToken) return '';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/handover/${inspection.shareToken}`;
  }, [inspection.shareToken]);

  const isExpired = React.useMemo(() => {
    if (!inspection.shareTokenExpiresAt) return false;
    return new Date(inspection.shareTokenExpiresAt).getTime() < Date.now();
  }, [inspection.shareTokenExpiresAt]);

  const handleGenerate = async () => {
    try {
      await createShareMutation.mutateAsync({
        inspectionId: inspection.id,
        expiresInDays: 14,
      });
      toast.success(t('shareLinkGeneratedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleRevoke = async () => {
    try {
      await revokeShareMutation.mutateAsync(inspection.id);
      toast.success(t('shareLinkRevokedToast'));
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t('shareLinkCopiedToast'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t('shareLinkCopyFailed'));
    }
  };

  const whatsAppHref = React.useMemo(() => {
    if (!shareUrl) return '#';
    const typeLabel =
      inspection.type === InspectionType.MOVE_IN
        ? locale === 'ar'
          ? 'محضر استلام الوحدة'
          : 'Move-In Inspection'
        : locale === 'ar'
          ? 'محضر تسليم الوحدة'
          : 'Move-Out Inspection';
    const text =
      locale === 'ar'
        ? `أهلاً ${inspection.tenantName}،\nده رابط ${typeLabel} للوحدة ${inspection.unitNumber} (${inspection.propertyName}) بتاريخ ${formatCairoDate(inspection.inspectedAt, 'ar')} عشان تراجع الصور والقراءات وتوقّع بالاستلام من موبايلك:\n${shareUrl}`
        : `Hi ${inspection.tenantName},\nHere is the ${typeLabel} report for unit ${inspection.unitNumber} (${inspection.propertyName}) dated ${formatCairoDate(inspection.inspectedAt, 'en')}. Please review the checklist and photos and sign online:\n${shareUrl}`;
    const phone = normalizeEgyptPhoneForWhatsApp(inspection.tenantPhone);
    const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(text)}`;
  }, [
    shareUrl,
    inspection.type,
    inspection.tenantName,
    inspection.unitNumber,
    inspection.propertyName,
    inspection.inspectedAt,
    inspection.tenantPhone,
    locale,
  ]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4 text-brand" />
            <span>{t('shareDialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>{t('shareDialogDesc')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {inspection.tenantSignedAt ? (
            <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {t('tenantSignedBannerTitle', {
                    name: inspection.tenantSignerName ?? inspection.tenantName,
                  })}
                </span>
              </div>
              <p className="opacity-90">
                {t('tenantSignedDateLabel', {
                  date: formatCairoDate(
                    inspection.tenantSignedAt.slice(0, 10),
                    locale,
                  ),
                })}
              </p>
              {inspection.tenantSignatureUrl ? (
                <div className="mt-1 w-48 overflow-hidden rounded-lg border border-emerald-500/30 bg-white p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={inspection.tenantSignatureUrl}
                    alt={inspection.tenantSignerName ?? 'Tenant Signature'}
                    className="h-14 w-full object-contain"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {inspection.shareToken && !isExpired ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-foreground">
                  {t('shareLinkActiveLabel')}
                </span>
                {inspection.shareTokenExpiresAt ? (
                  <Badge variant="neutral" className="text-[11px] tabular-nums">
                    {t('shareLinkExpiresAt', {
                      date: formatCairoDate(
                        inspection.shareTokenExpiresAt.slice(0, 10),
                        locale,
                      ),
                    })}
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  dir="ltr"
                  value={shareUrl}
                  data-testid="share-link-input"
                  className="h-9 font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => void handleCopy()}
                >
                  {copied ? (
                    <Check className="size-4 text-emerald-600" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  <span>{copied ? t('copiedLabel') : t('copyLink')}</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="size-4" />
                  <span>{t('sendViaWhatsApp')}</span>
                </a>

                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-input bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/60"
                >
                  <ExternalLink className="size-3.5" />
                  <span>{t('previewPublicLink')}</span>
                </a>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={createShareMutation.isPending}
                  onClick={() => void handleGenerate()}
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t('regenerateLink')}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={revokeShareMutation.isPending}
                  onClick={() => void handleRevoke()}
                >
                  <Trash2 className="size-3.5" />
                  <span>{t('revokeLink')}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/25 p-5 text-center">
              <Link2 className="size-7 text-brand" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {isExpired
                    ? t('shareLinkExpiredTitle')
                    : t('shareLinkEmptyTitle')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('shareLinkPrivacyNote')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={createShareMutation.isPending}
                onClick={() => void handleGenerate()}
              >
                {createShareMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Link2 className="size-4" />
                )}
                <span>{t('generateShareLinkCta')}</span>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
