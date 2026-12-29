'use client';

import * as React from 'react';
import { NotificationCategory, type SupportedLocale } from '@eirady/shared';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  Inbox,
  RefreshCw,
  Trash2,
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  useClearReadNotifications,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMarkNotificationUnread,
  useNotifications,
  useScanNotifications,
} from '@/features/notifications/hooks';
import { NotificationItem } from '@/features/notifications/notification-item';
import { groupNotificationsByDate } from '@/features/notifications/notification-meta';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';

type PopoverFilterTab = 'ALL' | 'UNREAD' | 'RENT' | 'BILLING';

export function NotificationCenter() {
  const t = useTranslations('notifications');
  const locale = useLocale() as SupportedLocale;
  const [open, setOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<PopoverFilterTab>('ALL');

  const queryParams = React.useMemo(
    () => ({
      limit: 25,
      unreadOnly: activeTab === 'UNREAD' ? true : undefined,
      category:
        activeTab === 'RENT'
          ? NotificationCategory.RENT
          : activeTab === 'BILLING'
            ? NotificationCategory.BILLING
            : undefined,
    }),
    [activeTab],
  );

  const notificationsQuery = useNotifications(queryParams);
  const markReadMutation = useMarkNotificationRead();
  const markUnreadMutation = useMarkNotificationUnread();
  const markAllMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();
  const clearReadMutation = useClearReadNotifications();
  const scanMutation = useScanNotifications();

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const items = React.useMemo(
    () => notificationsQuery.data?.items ?? [],
    [notificationsQuery.data?.items],
  );
  const hasReadItems = items.some((item) => item.readAt !== null);
  const groupedItems = React.useMemo(
    () => groupNotificationsByDate(items),
    [items],
  );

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

  const handleClearRead = async () => {
    try {
      const res = await clearReadMutation.mutateAsync();
      if (res.deletedCount > 0) {
        toast.success(t('clearedRead', { count: res.deletedCount }));
      }
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const tabs: Array<{
    key: PopoverFilterTab;
    label: string;
    badge?: number;
  }> = [
    { key: 'ALL', label: t('tabs.all') },
    {
      key: 'UNREAD',
      label: t('tabs.unread'),
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { key: 'RENT', label: t('tabs.rent') },
    { key: 'BILLING', label: t('tabs.billing') },
  ];

  const emptyMessage =
    activeTab === 'UNREAD'
      ? t('emptyUnread')
      : activeTab === 'BILLING'
        ? t('emptyBilling')
        : activeTab === 'RENT'
          ? t('emptyRent')
          : t('empty');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('title')}
                  className="relative h-9 w-9 text-muted-foreground hover:text-foreground"
                />
              }
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 ? (
                <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums shadow-xs">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </PopoverTrigger>
          }
        />
        <TooltipContent>{t('title')}</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        className="w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden sm:w-[26rem]"
      >
        {/* Single-line Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {t('shortTitle')}
            </h3>
            {unreadCount > 0 ? (
              <span className="shrink-0 rounded-full bg-brand-subtle px-2 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                {unreadCount}
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground hover:text-foreground sm:h-7 sm:w-7"
                    disabled={scanMutation.isPending}
                    onClick={() => void handleScan()}
                    aria-label={t('refresh')}
                  />
                }
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5',
                    scanMutation.isPending && 'animate-spin',
                  )}
                />
              </TooltipTrigger>
              <TooltipContent>{t('refresh')}</TooltipContent>
            </Tooltip>

            {unreadCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 gap-1 px-2.5 text-[11px] whitespace-nowrap text-brand hover:text-brand sm:h-7 sm:px-2"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
              >
                <CheckCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{t('markAllRead')}</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Segmented Filter Tabs */}
        <div
          role="tablist"
          aria-label={t('filterLabel')}
          className="flex items-center gap-1 overflow-x-auto border-b border-border/70 bg-muted/15 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:py-1',
                  isActive
                    ? 'bg-background text-foreground shadow-xs ring-1 ring-border/70'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                )}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined ? (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0 text-[10px] font-semibold tabular-nums',
                      isActive
                        ? 'bg-brand-subtle text-brand'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Notifications List */}
        <div className="dialog-scrollbar max-h-[min(24rem,62dvh)] overflow-y-auto">
          {notificationsQuery.isLoading ? (
            <div className="divide-y divide-border/60">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3 px-4 py-3.5">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : notificationsQuery.isError ? (
            <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
              <AlertCircle className="h-6 w-6 text-destructive/70" />
              <p className="text-xs text-muted-foreground">{t('loadError')}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => void notificationsQuery.refetch()}
              >
                {t('retry')}
              </Button>
            </div>
          ) : groupedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center text-xs text-muted-foreground">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/60">
                <Inbox className="h-5 w-5 opacity-60" />
              </div>
              <p className="max-w-[16rem] leading-relaxed">{emptyMessage}</p>
            </div>
          ) : (
            <div>
              {groupedItems.map((group) => (
                <div key={group.key}>
                  <div className="sticky top-0 z-10 border-b border-border/50 bg-muted/70 px-4 py-1 text-[10px] font-semibold tracking-wide text-muted-foreground backdrop-blur-sm">
                    {t(`groups.${group.key}`)}
                  </div>
                  <div className="divide-y divide-border/60">
                    {group.items.map((item) => (
                      <NotificationItem
                        key={item.id}
                        item={item}
                        variant="compact"
                        onMarkRead={(id) => markReadMutation.mutate(id)}
                        onMarkUnread={(id) => markUnreadMutation.mutate(id)}
                        onDelete={(id) => deleteMutation.mutate(id)}
                        onNavigate={() => setOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/25 px-4 py-2">
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-8 items-center text-xs font-medium text-brand hover:underline"
          >
            {t('viewAll')}
          </Link>

          {hasReadItems ? (
            <button
              type="button"
              disabled={clearReadMutation.isPending}
              onClick={() => void handleClearRead()}
              className="inline-flex min-h-8 items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" />
              <span>{t('clearRead')}</span>
            </button>
          ) : (
            <Link
              href="/rent-schedules"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-8 items-center text-[11px] font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              {t('viewSchedules')}
            </Link>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
