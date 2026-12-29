'use client';

import type {
  NotificationCategory,
  NotificationDto,
  NotificationScanResultDto,
  NotificationsListResponseDto,
} from '@eirady/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export interface NotificationsQueryParams {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
  category?: NotificationCategory;
  search?: string;
}

type NotificationsSnapshot = Array<
  [QueryKey, NotificationsListResponseDto | undefined]
>;

export function useNotifications(params: NotificationsQueryParams = {}) {
  const { limit = 30, offset = 0, unreadOnly, category, search } = params;

  return useQuery({
    queryKey: [
      'notifications',
      {
        limit,
        offset,
        unreadOnly: Boolean(unreadOnly),
        category: category ?? null,
        search: search?.trim() || null,
      },
    ],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set('limit', String(limit));
      if (offset > 0) qs.set('offset', String(offset));
      if (unreadOnly) qs.set('unreadOnly', 'true');
      if (category) qs.set('category', category);
      if (search?.trim()) qs.set('search', search.trim());
      return apiFetch<NotificationsListResponseDto>(
        `/notifications?${qs.toString()}`,
      );
    },
    refetchInterval: 60_000,
  });
}

function restoreSnapshots(
  queryClient: ReturnType<typeof useQueryClient>,
  snapshots?: NotificationsSnapshot,
) {
  if (!snapshots) return;
  for (const [key, data] of snapshots) {
    queryClient.setQueryData(key, data);
  }
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<NotificationDto>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueriesData<NotificationsListResponseDto>(
        { queryKey: ['notifications'] },
      );
      const nowIso = new Date().toISOString();

      for (const [key, data] of previous) {
        if (!data) continue;
        const target = data.items.find((item) => item.id === id);
        const wasUnread = target ? target.readAt === null : true;
        const queryMeta = Array.isArray(key)
          ? (key[1] as { unreadOnly?: boolean } | undefined)
          : undefined;

        const nextItems = queryMeta?.unreadOnly
          ? data.items.filter((item) => item.id !== id)
          : data.items.map((item) =>
              item.id === id && item.readAt === null
                ? { ...item, readAt: nowIso }
                : item,
            );

        queryClient.setQueryData<NotificationsListResponseDto>(key, {
          ...data,
          unreadCount: wasUnread
            ? Math.max(0, data.unreadCount - 1)
            : data.unreadCount,
          totalCount:
            queryMeta?.unreadOnly && target
              ? Math.max(0, data.totalCount - 1)
              : data.totalCount,
          items: nextItems,
        });
      }

      return { previous };
    },
    onError: (_err, _id, context) => {
      restoreSnapshots(queryClient, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkNotificationUnread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<NotificationDto>(`/notifications/${id}/unread`, {
        method: 'PATCH',
      }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueriesData<NotificationsListResponseDto>(
        { queryKey: ['notifications'] },
      );

      for (const [key, data] of previous) {
        if (!data) continue;
        const target = data.items.find((item) => item.id === id);
        const wasRead = target ? target.readAt !== null : true;

        queryClient.setQueryData<NotificationsListResponseDto>(key, {
          ...data,
          unreadCount: wasRead ? data.unreadCount + 1 : data.unreadCount,
          items: data.items.map((item) =>
            item.id === id ? { ...item, readAt: null } : item,
          ),
        });
      }

      return { previous };
    },
    onError: (_err, _id, context) => {
      restoreSnapshots(queryClient, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ updatedCount: number }>('/notifications/read-all', {
        method: 'POST',
      }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueriesData<NotificationsListResponseDto>(
        { queryKey: ['notifications'] },
      );
      const nowIso = new Date().toISOString();

      for (const [key, data] of previous) {
        if (!data) continue;
        const queryMeta = Array.isArray(key)
          ? (key[1] as { unreadOnly?: boolean } | undefined)
          : undefined;

        queryClient.setQueryData<NotificationsListResponseDto>(key, {
          ...data,
          unreadCount: 0,
          totalCount: queryMeta?.unreadOnly ? 0 : data.totalCount,
          items: queryMeta?.unreadOnly
            ? []
            : data.items.map((item) =>
                item.readAt === null ? { ...item, readAt: nowIso } : item,
              ),
        });
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      restoreSnapshots(queryClient, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deleted: true }>(`/notifications/${id}`, {
        method: 'DELETE',
      }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueriesData<NotificationsListResponseDto>(
        { queryKey: ['notifications'] },
      );

      for (const [key, data] of previous) {
        if (!data) continue;
        const target = data.items.find((item) => item.id === id);
        if (!target) continue;
        const wasUnread = target.readAt === null;

        queryClient.setQueryData<NotificationsListResponseDto>(key, {
          ...data,
          unreadCount: wasUnread
            ? Math.max(0, data.unreadCount - 1)
            : data.unreadCount,
          totalCount: Math.max(0, data.totalCount - 1),
          items: data.items.filter((item) => item.id !== id),
        });
      }

      return { previous };
    },
    onError: (_err, _id, context) => {
      restoreSnapshots(queryClient, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useClearReadNotifications() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ deletedCount: number }>('/notifications/read', {
        method: 'DELETE',
      }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueriesData<NotificationsListResponseDto>(
        { queryKey: ['notifications'] },
      );

      for (const [key, data] of previous) {
        if (!data) continue;
        const remaining = data.items.filter((item) => item.readAt === null);
        const removedCount = data.items.length - remaining.length;

        queryClient.setQueryData<NotificationsListResponseDto>(key, {
          ...data,
          totalCount: Math.max(0, data.totalCount - removedCount),
          items: remaining,
        });
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      restoreSnapshots(queryClient, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useScanNotifications() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<NotificationScanResultDto>('/notifications/scan', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
