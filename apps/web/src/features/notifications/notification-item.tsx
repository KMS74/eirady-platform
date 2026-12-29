'use client';

import * as React from 'react';
import type { NotificationDto, SupportedLocale } from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mail,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  cn,
  formatCairoDateTime,
  formatRelativeTime,
} from '@/lib/utils';
import { getNotificationMeta } from './notification-meta';

interface NotificationItemProps {
  item: NotificationDto;
  variant?: 'compact' | 'full';
  onMarkRead: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate?: () => void;
}

export function NotificationItem({
  item,
  variant = 'compact',
  onMarkRead,
  onMarkUnread,
  onDelete,
  onNavigate,
}: NotificationItemProps) {
  const t = useTranslations('notifications');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const isUnread = item.readAt === null;
  const meta = getNotificationMeta(item);
  const Icon = meta.icon;
  const DirectionArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  const title = locale === 'ar' ? item.titleAr : item.titleEn;
  const body = locale === 'ar' ? item.bodyAr : item.bodyEn;
  const relativeTime = formatRelativeTime(item.createdAt, locale);
  const exactDateTime = formatCairoDateTime(item.createdAt, locale);

  const handleOpen = () => {
    if (isUnread) {
      onMarkRead(item.id);
    }
    onNavigate?.();
    router.push(meta.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpen();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative flex w-full cursor-pointer items-start gap-3 border-s-2 text-start transition-colors outline-none focus-visible:bg-muted/60',
        variant === 'compact' ? 'px-3.5 py-3' : 'px-4 py-3.5',
        isUnread
          ? cn(meta.accentBarClass, 'bg-brand-subtle/20 hover:bg-brand-subtle/35')
          : 'border-s-transparent hover:bg-muted/40',
      )}
    >
      {/* Semantic Icon */}
      <div
        className={cn(
          'mt-0.5 flex shrink-0 items-center justify-center rounded-xl',
          variant === 'compact' ? 'h-8 w-8' : 'h-9 w-9',
          meta.iconContainerClass,
        )}
      >
        <Icon className={variant === 'compact' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              'leading-snug text-foreground',
              variant === 'compact' ? 'text-xs' : 'text-sm',
              isUnread ? 'font-semibold' : 'font-medium text-foreground/90',
            )}
          >
            {title}
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            {isUnread ? (
              <span
                aria-label={t('unreadIndicator')}
                className="h-2 w-2 rounded-full bg-brand"
              />
            ) : null}
          </div>
        </div>

        <p
          className={cn(
            'leading-relaxed text-muted-foreground',
            variant === 'compact' ? 'line-clamp-2 text-xs' : 'text-xs sm:text-sm',
          )}
        >
          {body}
        </p>

        {/* Footer meta row: timestamp + action CTA + quick actions */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-[11px] text-muted-foreground/80 tabular-nums"
                  />
                }
              >
                {relativeTime}
              </TooltipTrigger>
              <TooltipContent side="bottom">{exactDateTime}</TooltipContent>
            </Tooltip>

            <span aria-hidden className="text-muted-foreground/40">
              ·
            </span>

            <span className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] font-medium text-brand group-hover:underline">
              <span className="truncate">{t(`actions.${meta.actionKey}`)}</span>
              <DirectionArrow className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </div>

          {/* Quick triage controls */}
          <div
            className={cn(
              'flex shrink-0 items-center gap-0.5 transition-opacity',
              variant === 'compact'
                ? 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                : 'opacity-100',
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground sm:h-7 sm:w-7"
                    aria-label={isUnread ? t('markRead') : t('markUnread')}
                    onClick={() =>
                      isUnread ? onMarkRead(item.id) : onMarkUnread(item.id)
                    }
                  />
                }
              >
                {isUnread ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Mail className="h-3.5 w-3.5" />
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {isUnread ? t('markRead') : t('markUnread')}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive sm:h-7 sm:w-7"
                    aria-label={t('dismiss')}
                    onClick={() => onDelete(item.id)}
                  />
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
              </TooltipTrigger>
              <TooltipContent side="bottom">{t('dismiss')}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
}
