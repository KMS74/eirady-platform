'use client';

import * as React from 'react';
import { NotificationType, type SupportedLocale } from '@pms/shared';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useScanNotifications,
} from '@/features/notifications/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn, formatCairoDate } from '@/lib/utils';

export function NotificationCenter() {
  const t = useTranslations('notifications');
  const locale = useLocale() as SupportedLocale;
  const [open, setOpen] = React.useState(false);

  const notificationsQuery = useNotifications(25);
  const markOneMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const scanMutation = useScanNotifications();

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const items = notificationsQuery.data?.items ?? [];

  const handleScan = async () => {
    try {
      const res = await scanMutation.mutateAsync();
      if (res.createdCount > 0) {
        toast.success(t('scanCreated', { count: res.createdCount }));
      } else {
        toast.info(t('scanNone'));
      }
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('title')}
              className="relative h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 ? (
                <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t('title')}</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        className="w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden sm:w-96"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t('title')}
            </h3>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                {unreadCount}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  disabled={scanMutation.isPending}
                  onClick={() => void handleScan()}
                  aria-label={t('refresh')}
                >
                  <RefreshCw
                    className={cn(
                      'h-3.5 w-3.5',
                      scanMutation.isPending && 'animate-spin',
                    )}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('refresh')}</TooltipContent>
            </Tooltip>

            {unreadCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-[11px] text-brand hover:text-brand"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{t('markAllRead')}</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Alerts List */}
        <div className="dialog-scrollbar max-h-[min(22rem,65dvh)] divide-y divide-border/70 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center text-xs text-muted-foreground">
              <Bell className="h-6 w-6 opacity-40" />
              <p>{t('empty')}</p>
            </div>
          ) : (
            items.map((item) => {
              const isUnread = item.readAt === null;
              const isOverdue = item.type === NotificationType.RENT_OVERDUE;
              const isToday = item.type === NotificationType.RENT_DUE_TODAY;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isUnread) {
                      markOneMutation.mutate(item.id);
                    }
                  }}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-start transition-colors hover:bg-muted/40',
                    isUnread && 'bg-brand-subtle/20',
                  )}
                >
                  <div
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      isOverdue
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : isToday
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-brand-subtle text-brand',
                    )}
                  >
                    {isOverdue ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : isToday ? (
                      <Clock className="h-4 w-4" />
                    ) : (
                      <CalendarClock className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {locale === 'ar' ? item.titleAr : item.titleEn}
                      </p>
                      {isUnread ? (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" />
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {locale === 'ar' ? item.bodyAr : item.bodyEn}
                    </p>
                    <p className="text-[10px] text-muted-foreground/80 tabular-nums">
                      {formatCairoDate(item.createdAt.slice(0, 10), locale)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-muted/25 px-4 py-2.5 text-center">
          <Link
            href="/rent-schedules"
            onClick={() => setOpen(false)}
            className="text-xs font-medium text-brand hover:underline"
          >
            {t('viewSchedules')}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
