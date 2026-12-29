'use client';

import * as React from 'react';
import {
  NotificationCategory,
  type PaginationMeta,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertCircle,
  CheckCheck,
  Inbox,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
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
import { usePagination } from '@/hooks/use-pagination';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';

type CategoryFilter = 'ALL' | NotificationCategory;

export default function NotificationsPage() {
  const t = useTranslations('notifications');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [category, setCategory] = React.useState<CategoryFilter>('ALL');
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [confirmClearOpen, setConfirmClearOpen] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    resetPage();
  }, [category, unreadOnly, debouncedSearch, resetPage]);

  const offset = (page - 1) * limit;

  const notificationsQuery = useNotifications({
    limit,
    offset,
    unreadOnly: unreadOnly || undefined,
    category: category === 'ALL' ? undefined : category,
    search: debouncedSearch || undefined,
  });

  const markReadMutation = useMarkNotificationRead();
  const markUnreadMutation = useMarkNotificationUnread();
  const markAllMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();
  const clearReadMutation = useClearReadNotifications();
  const scanMutation = useScanNotifications();

  const items = React.useMemo(
    () => notificationsQuery.data?.items ?? [],
    [notificationsQuery.data?.items],
  );
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const totalCount = notificationsQuery.data?.totalCount ?? 0;
  const groupedItems = React.useMemo(
    () => groupNotificationsByDate(items),
    [items],
  );

  const meta: PaginationMeta = React.useMemo(
    () => ({
      page,
      limit,
      total: totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
    }),
    [page, limit, totalCount],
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
      setConfirmClearOpen(false);
      if (res.deletedCount > 0) {
        toast.success(t('clearedRead', { count: res.deletedCount }));
      } else {
        toast.info(t('clearReadNone'));
      }
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const categoryTabs: Array<{ key: CategoryFilter; label: string }> = [
    { key: 'ALL', label: t('tabs.all') },
    { key: NotificationCategory.RENT, label: t('tabs.rent') },
    { key: NotificationCategory.BILLING, label: t('tabs.billing') },
  ];

  const hasActiveFilters =
    category !== 'ALL' || unreadOnly || debouncedSearch.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {t('pageTitle')}
            </h1>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
                {t('unreadBadge', { count: unreadCount })}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('pageSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={scanMutation.isPending}
            onClick={() => void handleScan()}
          >
            <RefreshCw
              className={cn(
                'me-1.5 h-3.5 w-3.5',
                scanMutation.isPending && 'animate-spin',
              )}
            />
            {t('refresh')}
          </Button>

          {unreadCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
            >
              <CheckCheck className="me-1.5 h-3.5 w-3.5 text-brand" />
              {t('markAllRead')}
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={clearReadMutation.isPending || totalCount === 0}
            onClick={() => setConfirmClearOpen(true)}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="me-1.5 h-3.5 w-3.5" />
            {t('clearRead')}
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label={t('filterLabel')}
              className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-muted/60 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {categoryTabs.map((tab) => {
                const isActive = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setCategory(tab.key)}
                    className={cn(
                      'shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 sm:ps-2">
              <Switch
                id="notifications-unread-only"
                checked={unreadOnly}
                onCheckedChange={setUnreadOnly}
              />
              <Label
                htmlFor="notifications-unread-only"
                className="cursor-pointer text-xs font-medium text-muted-foreground"
              >
                {t('unreadOnlyToggle')}
              </Label>
            </div>
          </div>

          <div className="relative w-full md:w-64 lg:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="h-9 pe-8 ps-9 text-xs sm:text-sm"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label={t('clearSearch')}
                onClick={() => setSearchInput('')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Notifications Feed */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {notificationsQuery.isLoading ? (
            <div className="divide-y divide-border/60">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3 p-4">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : notificationsQuery.isError ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-destructive/70" />
              <p className="text-sm text-muted-foreground">{t('loadError')}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void notificationsQuery.refetch()}
              >
                {t('retry')}
              </Button>
            </div>
          ) : groupedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60">
                <Inbox className="h-6 w-6 text-muted-foreground/70" />
              </div>
              <p className="max-w-sm text-sm text-muted-foreground">
                {hasActiveFilters ? t('emptyFiltered') : t('empty')}
              </p>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCategory('ALL');
                    setUnreadOnly(false);
                    setSearchInput('');
                  }}
                >
                  {t('resetFilters')}
                </Button>
              ) : null}
            </div>
          ) : (
            <div>
              {groupedItems.map((group) => (
                <div key={group.key}>
                  <div className="border-b border-border/60 bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground">
                    {t(`groups.${group.key}`)}
                  </div>
                  <div className="divide-y divide-border/60">
                    {group.items.map((item) => (
                      <NotificationItem
                        key={item.id}
                        item={item}
                        variant="full"
                        onMarkRead={(id) => markReadMutation.mutate(id)}
                        onMarkUnread={(id) => markUnreadMutation.mutate(id)}
                        onDelete={(id) => deleteMutation.mutate(id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {totalCount > 0 ? (
        <DataTablePagination
          meta={meta}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
          isFetching={notificationsQuery.isFetching}
        />
      ) : null}

      <ConfirmActionDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title={t('clearReadConfirmTitle')}
        description={t('clearReadConfirmDescription')}
        confirmLabel={t('clearRead')}
        destructive
        loading={clearReadMutation.isPending}
        onConfirm={handleClearRead}
      />
    </div>
  );
}
