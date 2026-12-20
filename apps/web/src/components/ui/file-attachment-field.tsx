'use client';

import * as React from 'react';
import type { AttachmentEntityType, SupportedLocale } from '@pms/shared';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Eye,
  FileText,
  ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { BILLING_KEYS } from '@/features/billing/hooks';
import { AttachmentPreviewDialog } from '@/components/ui/attachment-preview-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { uploadAttachmentFile } from '@/features/attachments/api';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

export interface UploadedAttachmentValue {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface FileAttachmentFieldProps {
  id?: string;
  entityType: AttachmentEntityType;
  label: string;
  description?: string;
  optionalLabel?: string;
  value: UploadedAttachmentValue | null;
  onChange: (value: UploadedAttachmentValue | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileFormatBadge(mimeType: string, name: string): string {
  if (mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) {
    return 'PDF';
  }
  if (mimeType === 'image/png' || name.toLowerCase().endsWith('.png')) {
    return 'PNG';
  }
  if (mimeType === 'image/webp' || name.toLowerCase().endsWith('.webp')) {
    return 'WEBP';
  }
  return 'JPG';
}

function isAllowedFile(file: File): boolean {
  if (file.type && ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function FileAttachmentField({
  id,
  entityType,
  label,
  description,
  optionalLabel,
  value,
  onChange,
  onUploadingChange,
  disabled = false,
  className,
}: FileAttachmentFieldProps) {
  const tAtt = useTranslations('attachments');
  const locale = useLocale() as SupportedLocale;
  const queryClient = useQueryClient();

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const localObjectUrlRef = React.useRef<string | null>(null);

  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [pendingFileMeta, setPendingFileMeta] = React.useState<{
    name: string;
    sizeBytes: number;
  } | null>(null);
  const [inlineError, setInlineError] = React.useState<string | null>(null);

  const revokeLocalObjectUrl = React.useCallback(() => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    if (!value) {
      setPreviewOpen(false);
      revokeLocalObjectUrl();
    }
  }, [value, revokeLocalObjectUrl]);

  React.useEffect(() => {
    return () => {
      revokeLocalObjectUrl();
    };
  }, [revokeLocalObjectUrl]);

  const setUploadingState = React.useCallback(
    (next: boolean) => {
      setIsUploading(next);
      onUploadingChange?.(next);
    },
    [onUploadingChange],
  );

  const processFile = React.useCallback(
    async (file: File) => {
      setInlineError(null);

      if (!isAllowedFile(file)) {
        setInlineError(tAtt('invalidType'));
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setInlineError(tAtt('fileTooLarge'));
        return;
      }

      setPendingFileMeta({ name: file.name, sizeBytes: file.size });
      setUploadingState(true);

      try {
        const uploaded = await uploadAttachmentFile(entityType, file);

        // Revoke any previous local object URL before assigning the new one
        revokeLocalObjectUrl();

        const localPreviewUrl = URL.createObjectURL(file);
        localObjectUrlRef.current = localPreviewUrl;

        onChange({
          id: uploaded.id,
          name: uploaded.originalName,
          mimeType: uploaded.mimeType || file.type,
          sizeBytes: uploaded.sizeBytes || file.size,
          previewUrl: localPreviewUrl,
          downloadUrl: uploaded.downloadUrl,
        });
        void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
      } catch (error) {
        const localized = localizeApiError(error, locale);
        setInlineError(localized);
        toast.error(localized);
      } finally {
        setPendingFileMeta(null);
        setUploadingState(false);
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }
    },
    [
      entityType,
      locale,
      onChange,
      queryClient,
      revokeLocalObjectUrl,
      setUploadingState,
      tAtt,
    ],
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || isUploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const openFilePicker = () => {
    if (disabled || isUploading) return;
    inputRef.current?.click();
  };

  const handleRemove = () => {
    setPreviewOpen(false);
    revokeLocalObjectUrl();
    setInlineError(null);
    onChange(null);
  };

  const isImage = Boolean(value?.mimeType.startsWith('image/'));
  const canPreview = Boolean(
    value && (value.previewUrl || value.downloadUrl || value.id),
  );
  const formatBadge = value
    ? getFileFormatBadge(value.mimeType, value.name)
    : null;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-sm font-medium text-foreground"
        >
          {label}
          {optionalLabel ? (
            <span className="ms-1.5 text-xs font-normal text-muted-foreground">
              ({optionalLabel})
            </span>
          ) : null}
        </Label>
      </div>

      {description ? (
        <p className="text-xs text-muted-foreground">{description}</p>
      ) : null}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept=".pdf,image/jpeg,image/png,image/webp"
        disabled={disabled || isUploading}
        onChange={handleInputChange}
        className="sr-only"
      />

      {isUploading ? (
        <div className="rounded-xl border border-brand/40 bg-brand-subtle/30 p-4 transition-colors">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-foreground">
                  {pendingFileMeta?.name ?? tAtt('uploading')}
                </span>
                {pendingFileMeta ? (
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {formatFileSize(pendingFileMeta.sizeBytes)}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-brand">{tAtt('uploading')}</p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand/15">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-brand" />
              </div>
            </div>
          </div>
        </div>
      ) : value ? (
        <div className="group rounded-xl border border-emerald-500/35 bg-emerald-500/[0.04] p-3.5 transition-colors dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {isImage && value.previewUrl ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      aria-label={tAtt('preview')}
                      className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={value.previewUrl}
                        alt={value.name}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tAtt('preview')}</TooltipContent>
                </Tooltip>
              ) : canPreview ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      aria-label={tAtt('preview')}
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        formatBadge === 'PDF'
                          ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400'
                          : 'border-brand/25 bg-brand-subtle text-brand',
                      )}
                    >
                      {formatBadge === 'PDF' ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <ImageIcon className="h-5 w-5" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tAtt('preview')}</TooltipContent>
                </Tooltip>
              ) : (
                <div
                  className={cn(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border',
                    formatBadge === 'PDF'
                      ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400'
                      : 'border-brand/25 bg-brand-subtle text-brand',
                  )}
                >
                  {formatBadge === 'PDF' ? (
                    <FileText className="h-5 w-5" />
                  ) : (
                    <ImageIcon className="h-5 w-5" />
                  )}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <p
                  className="truncate text-sm font-medium text-foreground"
                  title={value.name}
                >
                  {value.name}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {tAtt('uploaded')}
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
                    {formatBadge}
                  </span>
                  <span className="tabular-nums">
                    {formatFileSize(value.sizeBytes)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:shrink-0 sm:flex-nowrap">
              {canPreview ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1.5 px-2.5 text-xs sm:h-8"
                  onClick={() => setPreviewOpen(true)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{tAtt('preview')}</span>
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 px-2.5 text-xs sm:h-8"
                disabled={disabled}
                onClick={openFilePicker}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{tAtt('replace')}</span>
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:h-8 sm:w-8"
                      disabled={disabled}
                      onClick={handleRemove}
                      aria-label={tAtt('remove')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{tAtt('remove')}</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={openFilePicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFilePicker();
            }
          }}
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'group relative flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-dashed px-5 py-6 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isDragging
              ? 'border-brand bg-brand-subtle/40 ring-2 ring-brand/20'
              : inlineError
                ? 'border-destructive/60 bg-destructive/[0.03] hover:border-destructive'
                : 'border-border bg-muted/25 hover:border-brand/60 hover:bg-brand-subtle/20',
            disabled && 'pointer-events-none opacity-60',
          )}
        >
          <div
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-xl border transition-colors',
              isDragging
                ? 'border-brand/40 bg-brand text-brand-foreground'
                : 'border-border/80 bg-card text-muted-foreground shadow-sm group-hover:border-brand/40 group-hover:text-brand',
            )}
          >
            <CloudUpload className="h-5 w-5" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {isDragging ? tAtt('dropActive') : tAtt('dropPrompt')}
            </p>
            <p className="text-xs text-muted-foreground">
              {tAtt('formatsHint')}
            </p>
          </div>
        </div>
      )}

      {inlineError ? (
        <p className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{inlineError}</span>
        </p>
      ) : null}

      <AttachmentPreviewDialog
        open={previewOpen && Boolean(value)}
        onOpenChange={setPreviewOpen}
        attachment={value}
      />
    </div>
  );
}
