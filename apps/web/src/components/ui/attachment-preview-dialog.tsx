'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { fetchAttachmentDownloadUrl } from '@/features/attachments/api';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';

export interface AttachmentPreviewTarget {
  id?: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
  /** Local blob: URL or presigned URL used for immediate inline rendering */
  previewUrl?: string;
  /** Presigned https:// URL preferred for "Open in new tab" */
  downloadUrl?: string;
}

export interface AttachmentPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attachment: AttachmentPreviewTarget | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPdfAttachment(mimeType?: string, name?: string): boolean {
  if (mimeType?.toLowerCase() === 'application/pdf') return true;
  if (name?.toLowerCase().endsWith('.pdf')) return true;
  return false;
}

function isImageAttachment(mimeType?: string, name?: string): boolean {
  if (mimeType?.toLowerCase().startsWith('image/')) return true;
  const lower = name?.toLowerCase() ?? '';
  return (
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  );
}

function getFormatBadge(mimeType?: string, name?: string): string | null {
  if (isPdfAttachment(mimeType, name)) return 'PDF';
  if (
    mimeType?.toLowerCase() === 'image/png' ||
    name?.toLowerCase().endsWith('.png')
  ) {
    return 'PNG';
  }
  if (
    mimeType?.toLowerCase() === 'image/webp' ||
    name?.toLowerCase().endsWith('.webp')
  ) {
    return 'WEBP';
  }
  if (isImageAttachment(mimeType, name)) return 'JPG';
  return null;
}

export function AttachmentPreviewDialog({
  open,
  onOpenChange,
  attachment,
}: AttachmentPreviewDialogProps) {
  const tAtt = useTranslations('attachments');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const hasAttachment = Boolean(attachment);
  const attachmentId = attachment?.id;
  const initialPreviewUrl = attachment?.previewUrl;
  const initialDownloadUrl = attachment?.downloadUrl;

  const sessionKey = `${open ? 'open' : 'closed'}:${attachmentId ?? ''}:${initialPreviewUrl ?? ''}:${initialDownloadUrl ?? ''}`;

  const [fetchState, setFetchState] = React.useState<{
    key: string;
    status: 'loading' | 'success' | 'error';
    meta?: {
      id: string;
      name: string;
      mimeType: string;
      downloadUrl: string;
    };
    error?: string;
  } | null>(null);
  const [failedKey, setFailedKey] = React.useState<string | null>(null);
  const [refreshedKey, setRefreshedKey] = React.useState<string | null>(null);
  const [zoomedKey, setZoomedKey] = React.useState<string | null>(null);

  const needsInitialFetch = Boolean(
    open && hasAttachment && !initialPreviewUrl && !initialDownloadUrl && attachmentId,
  );

  const loadSignedUrl = React.useCallback(
    async (id: string, key: string) => {
      setFetchState({ key, status: 'loading' });
      setFailedKey(null);

      try {
        const signed = await fetchAttachmentDownloadUrl(id);
        setFetchState({
          key,
          status: 'success',
          meta: {
            id: signed.id,
            name: signed.originalName,
            mimeType: signed.mimeType,
            downloadUrl: signed.downloadUrl,
          },
        });
      } catch (error) {
        setFetchState({
          key,
          status: 'error',
          error: localizeApiError(error, locale),
        });
      }
    },
    [locale],
  );

  React.useEffect(() => {
    if (!needsInitialFetch || !attachmentId) {
      return undefined;
    }

    let cancelled = false;

    fetchAttachmentDownloadUrl(attachmentId)
      .then((signed) => {
        if (cancelled) return;
        setFetchState({
          key: sessionKey,
          status: 'success',
          meta: {
            id: signed.id,
            name: signed.originalName,
            mimeType: signed.mimeType,
            downloadUrl: signed.downloadUrl,
          },
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setFetchState({
          key: sessionKey,
          status: 'error',
          error: localizeApiError(error, locale),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [needsInitialFetch, attachmentId, sessionKey, locale]);

  const activeFetch = fetchState?.key === sessionKey ? fetchState : null;
  const isLoading =
    activeFetch?.status === 'loading' || (needsInitialFetch && !activeFetch);
  const errorMessage =
    activeFetch?.status === 'error' ? (activeFetch.error ?? null) : null;
  const effectiveFetched =
    activeFetch?.status === 'success' && activeFetch.meta?.id === attachmentId
      ? activeFetch.meta
      : null;
  const imageLoadFailed = failedKey === sessionKey;
  const hasAutoRefreshed = refreshedKey === sessionKey;
  const isZoomed = zoomedKey === sessionKey;

  const displayName =
    effectiveFetched?.name ?? attachment?.name ?? tAtt('preview');
  const displayMimeType = effectiveFetched?.mimeType ?? attachment?.mimeType;
  const displaySizeBytes = attachment?.sizeBytes;

  // Prefer freshly fetched URL after an expired-URL refresh; otherwise use local previewUrl for instant rendering.
  const inlineUrl =
    effectiveFetched?.downloadUrl ?? initialPreviewUrl ?? initialDownloadUrl;

  // Prefer presigned https:// URL for opening in a new tab so it stays valid even if the parent dialog closes.
  const externalUrl =
    effectiveFetched?.downloadUrl ?? initialDownloadUrl ?? initialPreviewUrl;

  const isExternalBlob = Boolean(externalUrl?.startsWith('blob:'));
  const isPdf = isPdfAttachment(displayMimeType, displayName);
  const isImage = !isPdf && isImageAttachment(displayMimeType, displayName);
  const formatBadge = getFormatBadge(displayMimeType, displayName);

  const handleImageError = () => {
    if (
      attachmentId &&
      !hasAutoRefreshed &&
      inlineUrl &&
      !inlineUrl.startsWith('blob:')
    ) {
      setRefreshedKey(sessionKey);
      void loadSignedUrl(attachmentId, sessionKey);
      return;
    }
    setFailedKey(sessionKey);
  };

  const handleRetry = () => {
    if (attachmentId) {
      setRefreshedKey(sessionKey);
      void loadSignedUrl(attachmentId, sessionKey);
    } else {
      setFailedKey(null);
      setFetchState(null);
    }
  };

  const toggleZoom = () => {
    setZoomedKey((prev) => (prev === sessionKey ? null : sessionKey));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] max-w-4xl flex-col gap-4 overflow-hidden p-4 sm:p-6">
        <DialogHeader className="shrink-0 space-y-1">
          <div className="flex items-center gap-2.5 pe-8">
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                isPdf
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400'
                  : 'border-brand/25 bg-brand-subtle text-brand',
              )}
            >
              {isPdf ? (
                <FileText className="h-4 w-4" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-base" title={displayName}>
                {displayName}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2 text-xs">
                {formatBadge ? (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
                    {formatBadge}
                  </span>
                ) : null}
                {typeof displaySizeBytes === 'number' ? (
                  <span className="tabular-nums">
                    {formatFileSize(displaySizeBytes)}
                  </span>
                ) : (
                  <span className="sr-only">{tAtt('preview')}</span>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="relative flex min-h-[260px] flex-1 flex-col items-center justify-center overflow-auto rounded-xl border border-border/80 bg-muted/30 p-3">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2.5 py-12 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-brand" />
              <p className="text-sm">{tAtt('loadingPreview')}</p>
            </div>
          ) : errorMessage || imageLoadFailed || !inlineUrl ? (
            <div className="flex max-w-md flex-col items-center gap-3 py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertCircle className="h-5 w-5" />
              </div>
              <p className="text-sm text-muted-foreground">
                {errorMessage ?? tAtt('previewError')}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {attachmentId ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{tAtt('retry')}</span>
                  </Button>
                ) : null}
                {externalUrl ? (
                  <Button
                    render={
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel={isExternalBlob ? undefined : 'noopener noreferrer'}
                      />
                    }
                    nativeButton={false}
                    size="sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{tAtt('openInNewTab')}</span>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : isPdf ? (
            <div className="flex h-full w-full flex-col gap-2">
              <iframe
                src={inlineUrl}
                title={displayName}
                className="h-[64dvh] w-full rounded-lg border border-border bg-white"
              />
              <p className="text-center text-xs text-muted-foreground">
                {tAtt('pdfFallbackHint')}
              </p>
            </div>
          ) : isImage ? (
            <div className="flex w-full items-center justify-center overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inlineUrl}
                alt={displayName}
                onError={handleImageError}
                onClick={toggleZoom}
                className={cn(
                  'rounded-lg shadow-xs transition-all',
                  isZoomed
                    ? 'max-h-none max-w-none cursor-zoom-out'
                    : 'max-h-[65dvh] max-w-full cursor-zoom-in object-contain',
                )}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <FileText className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {tAtt('pdfFallbackHint')}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 flex-row flex-wrap items-center justify-between gap-2 sm:justify-between">
          <div className="flex items-center gap-1.5">
            {isImage && inlineUrl && !isLoading && !imageLoadFailed ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleZoom}
              >
                {isZoomed ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" />
                    <span>{tAtt('zoomOut')}</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>{tAtt('zoomIn')}</span>
                  </>
                )}
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {externalUrl ? (
              <>
                <Button
                  render={
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel={isExternalBlob ? undefined : 'noopener noreferrer'}
                    />
                  }
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{tAtt('openInNewTab')}</span>
                </Button>
                <Button
                  render={
                    <a
                      href={inlineUrl ?? externalUrl}
                      download={displayName}
                      target={
                        (inlineUrl ?? externalUrl).startsWith('blob:')
                          ? undefined
                          : '_blank'
                      }
                      rel={
                        (inlineUrl ?? externalUrl).startsWith('blob:')
                          ? undefined
                          : 'noopener noreferrer'
                      }
                    />
                  }
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{tAtt('download')}</span>
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              {tCommon('close')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
