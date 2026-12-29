'use client';

import * as React from 'react';
import { type SupportedLocale } from '@eirady/shared';
import { Camera, FilePlus2, Loader2, RotateCcw, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { localizeApiError } from '@/lib/api/error-messages';
import { useCreateInspectionAddendum, useReopenInspection } from './hooks';

export function ReopenInspectionDialog({
  open,
  onOpenChange,
  inspectionId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inspectionId: string;
}) {
  const t = useTranslations('inspections');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const reopenMutation = useReopenInspection();
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (open) setReason('');
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 5) return;
    try {
      await reopenMutation.mutateAsync({ inspectionId, reason: trimmed });
      toast.success(t('reopenedToast'));
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="size-4 text-amber-600 dark:text-amber-400" />
            <span>{t('reopenDialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>{t('reopenDialogDesc')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reopen-reason">{t('reopenReasonLabel')}</Label>
            <Textarea
              id="reopen-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('reopenReasonPlaceholder')}
              maxLength={500}
            />
            <p className="text-[11px] text-muted-foreground">
              {t('reopenReasonHint')}
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={reason.trim().length < 5 || reopenMutation.isPending}
            >
              {reopenMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RotateCcw className="size-4" />
              )}
              <span>{t('reopenConfirmCta')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddInspectionAddendumDialog({
  open,
  onOpenChange,
  inspectionId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inspectionId: string;
}) {
  const t = useTranslations('inspections');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const addendumMutation = useCreateInspectionAddendum();

  const [note, setNote] = React.useState('');
  const [files, setFiles] = React.useState<File[]>([]);

  React.useEffect(() => {
    if (open) {
      setNote('');
      setFiles([]);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (trimmed.length < 2) return;
    try {
      await addendumMutation.mutateAsync({
        inspectionId,
        note: trimmed,
        files,
      });
      toast.success(t('addendumAddedToast'));
      onOpenChange(false);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FilePlus2 className="size-4 text-brand" />
            <span>{t('addendumDialogTitle')}</span>
          </DialogTitle>
          <DialogDescription>{t('addendumDialogDesc')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="addendum-note">{t('addendumNoteLabel')}</Label>
            <Textarea
              id="addendum-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('addendumNotePlaceholder')}
              maxLength={3000}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>{t('addendumPhotosLabel')}</Label>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50">
                <Camera className="size-3.5 text-brand" />
                <span>{t('addPhotos')}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files ?? []);
                    if (selected.length > 0) {
                      setFiles((prev) => [...prev, ...selected].slice(0, 10));
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {files.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {files.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2 py-1 text-xs"
                  >
                    <span className="max-w-[160px] truncate">{file.name}</span>
                    <button
                      type="button"
                      aria-label={tCommon('delete')}
                      onClick={() =>
                        setFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={note.trim().length < 2 || addendumMutation.isPending}
            >
              {addendumMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FilePlus2 className="size-4" />
              )}
              <span>{t('addendumSubmitCta')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PrintableSignatureBlock({
  tenantName,
  tenantSignatureUrl,
  tenantSignerName,
  tenantSignedAt,
}: {
  tenantName: string;
  tenantSignatureUrl?: string | null;
  tenantSignerName?: string | null;
  tenantSignedAt?: string | null;
}) {
  const t = useTranslations('inspections');

  return (
    <div className="mt-8 hidden grid-cols-2 gap-8 border-t border-border pt-6 print:grid print:break-inside-avoid">
      <div className="flex flex-col gap-5">
        <p className="text-sm font-semibold text-foreground">
          {t('printSignatureLandlord')}
        </p>
        <div className="space-y-3 text-xs text-muted-foreground">
          <div className="border-b border-dashed border-muted-foreground/60 pb-5">
            {t('printSignatureLine')}
          </div>
          <div className="border-b border-dashed border-muted-foreground/60 pb-2">
            {t('printNationalIdLine')}
          </div>
          <div className="border-b border-dashed border-muted-foreground/60 pb-2">
            {t('printDateLine')}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <p className="text-sm font-semibold text-foreground">
          {t('printSignatureTenant')} —{' '}
          <bdi>{tenantSignerName || tenantName}</bdi>
        </p>
        {tenantSignatureUrl ? (
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="w-52 rounded-lg border border-border bg-white p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tenantSignatureUrl}
                alt={tenantSignerName || tenantName}
                className="h-16 w-full object-contain"
              />
            </div>
            {tenantSignedAt ? (
              <p className="tabular-nums">
                {t('printDateLine')} {tenantSignedAt.slice(0, 10)}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3 text-xs text-muted-foreground">
            <div className="border-b border-dashed border-muted-foreground/60 pb-5">
              {t('printSignatureLine')}
            </div>
            <div className="border-b border-dashed border-muted-foreground/60 pb-2">
              {t('printNationalIdLine')}
            </div>
            <div className="border-b border-dashed border-muted-foreground/60 pb-2">
              {t('printDateLine')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
