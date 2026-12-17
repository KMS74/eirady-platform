'use client';

import type { SupportedLocale, UserProfileDto } from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { setClientLocaleCookie } from '@/lib/utils';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const res = await apiFetch<{ user: UserProfileDto }>('/auth/me');
      return res.user;
    },
    retry: false,
  });
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const res = await apiFetch<{ user: UserProfileDto }>('/auth/login', {
        method: 'POST',
        body: payload,
        skipAuthRefresh: true,
      });
      return res.user;
    },
    onSuccess: (user) => {
      setClientLocaleCookie(user.preferredLanguage);
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
    },
  });
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  preferredLanguage?: SupportedLocale;
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const res = await apiFetch<{ user: UserProfileDto }>('/auth/register', {
        method: 'POST',
        body: payload,
        skipAuthRefresh: true,
      });
      return res.user;
    },
    onSuccess: (user) => {
      setClientLocaleCookie(user.preferredLanguage);
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiFetch<{ success: true }>('/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      });
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export interface UpdateProfilePayload {
  fullName?: string;
  businessName?: string | null;
  phone?: string | null;
  preferredLanguage?: SupportedLocale;
  timezone?: string;
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateProfilePayload) =>
      apiFetch<UserProfileDto>('/users/me', {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: (updated) => {
      setClientLocaleCookie(updated.preferredLanguage);
      queryClient.setQueryData(AUTH_QUERY_KEY, updated);
    },
  });
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (payload: ChangePasswordPayload) =>
      apiFetch<void>('/users/me/change-password', {
        method: 'POST',
        body: payload,
      }),
  });
}
