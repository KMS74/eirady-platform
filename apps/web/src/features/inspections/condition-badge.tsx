'use client';

import * as React from 'react';
import {
  InspectionStatus,
  ItemCondition,
  type InspectionPhotoDto,
  type InspectionStatus as InspectionStatusValue,
  type ItemCondition as ItemConditionValue,
} from '@eirady/shared';
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  FileEdit,
  HelpCircle,
  Lock,
  MinusCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function InspectionConditionBadge({
  condition,
  className,
}: {
  condition: ItemConditionValue;
  className?: string;
}) {
  const t = useTranslations('inspections');

  switch (condition) {
    case ItemCondition.GOOD:
      return (
        <Badge
          variant="neutral"
          className={cn(
            'gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
            className,
          )}
        >
          <CheckCircle2 className="size-3" />
          <span>{t('conditions.GOOD')}</span>
        </Badge>
      );
    case ItemCondition.FAIR:
      return (
        <Badge
          variant="neutral"
          className={cn(
            'gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
            className,
          )}
        >
          <HelpCircle className="size-3" />
          <span>{t('conditions.FAIR')}</span>
        </Badge>
      );
    case ItemCondition.DAMAGED:
      return (
        <Badge
          variant="neutral"
          className={cn(
            'gap-1 border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300',
            className,
          )}
        >
          <AlertTriangle className="size-3" />
          <span>{t('conditions.DAMAGED')}</span>
        </Badge>
      );
    case ItemCondition.MISSING:
      return (
        <Badge
          variant="destructive"
          className={cn('gap-1', className)}
        >
          <CircleSlash className="size-3" />
          <span>{t('conditions.MISSING')}</span>
        </Badge>
      );
    case ItemCondition.NOT_APPLICABLE:
    default:
      return (
        <Badge variant="neutral" className={cn('gap-1', className)}>
          <MinusCircle className="size-3" />
          <span>{t('conditions.NOT_APPLICABLE')}</span>
        </Badge>
      );
  }
}

export function InspectionStatusBadge({
  status,
  className,
}: {
  status: InspectionStatusValue;
  className?: string;
}) {
  const t = useTranslations('inspections');

  if (status === InspectionStatus.FINALIZED) {
    return (
      <Badge
        variant="neutral"
        className={cn(
          'gap-1 border-brand/30 bg-brand-subtle/70 text-brand',
          className,
        )}
      >
        <Lock className="size-3" />
        <span>{t('statuses.FINALIZED')}</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="neutral"
      className={cn(
        'gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        className,
      )}
    >
      <FileEdit className="size-3" />
      <span>{t('statuses.DRAFT')}</span>
    </Badge>
  );
}

export function InspectionPhotoLightbox({
  photo,
  onClose,
}: {
  photo: InspectionPhotoDto | null;
  onClose: () => void;
}) {
  const t = useTranslations('inspections');

  return (
    <Dialog open={Boolean(photo)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle className="truncate text-sm">
            {photo?.originalName ?? t('photoPreview')}
          </DialogTitle>
        </DialogHeader>
        {photo ? (
          <div className="flex max-h-[75dvh] items-center justify-center overflow-hidden rounded-xl bg-muted/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.downloadUrl}
              alt={photo.originalName}
              className="max-h-[75dvh] w-auto object-contain"
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
