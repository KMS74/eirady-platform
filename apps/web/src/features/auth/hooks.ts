'use client';

import type {
  AccountDeletionStatusDto,
  ForgotPasswordResponseDto,
  OnboardingStatusDto,
  RegisterResponseDto,
  ResendVerificationResponseDto,
  ResetPasswordResponseDto,
  SupportedLocale,
  UserProfileDto,
  VerifyEmailResponseDto,
} from '@eirady/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { setClientLocaleCookie } from '@/lib/utils';
import { applyLocalizedZodErrorMap } from '@/lib/validations/zod-error-map';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

const inFlightVerifyTokens = new Map<string, Promise<VerifyEmailResponseDto>>();

function verifyEmailTokenDeduped(
  token: string,
): Promise<VerifyEmailResponseDto> {
  const existing = inFlightVerifyTokens.get(token);
  if (existing) {
    return existing;
  }

  const requestPromise = apiFetch<VerifyEmailResponseDto>(
    '/auth/verify-email',
    {
      method: 'POST',
      body: { token },
      skipAuthRefresh: true,
    },
  ).finally(() => {
    inFlightVerifyTokens.delete(token);
  });

  inFlightVerifyTokens.set(token, requestPromise);
  return requestPromise;
}

export function useCurrentUser(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const res = await apiFetch<{ user: UserProfileDto }>('/auth/me');
      return res.user;
    },
    enabled: options?.enabled ?? true,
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
      applyLocalizedZodErrorMap(user.preferredLanguage);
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
  return useMutation({
    mutationFn: async (payload: RegisterPayload) =>
      apiFetch<RegisterResponseDto>('/auth/register', {
        method: 'POST',
        body: payload,
        skipAuthRefresh: true,
      }),
    onSuccess: (res) => {
      setClientLocaleCookie(res.user.preferredLanguage);
      applyLocalizedZodErrorMap(res.user.preferredLanguage);
    },
  });
}

export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => verifyEmailTokenDeduped(token),
    onSuccess: (res) => {
      setClientLocaleCookie(res.user.preferredLanguage);
      applyLocalizedZodErrorMap(res.user.preferredLanguage);
      queryClient.setQueryData(AUTH_QUERY_KEY, res.user);
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: async (email: string) =>
      apiFetch<ResendVerificationResponseDto>('/auth/resend-verification', {
        method: 'POST',
        body: { email },
        skipAuthRefresh: true,
      }),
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
      applyLocalizedZodErrorMap(updated.preferredLanguage);
      queryClient.setQueryData(AUTH_QUERY_KEY, updated);
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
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
      apiFetch<void>('/users/me/password', {
        method: 'PATCH',
        body: payload,
      }),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) =>
      apiFetch<ForgotPasswordResponseDto>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
        skipAuthRefresh: true,
      }),
  });
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) =>
      apiFetch<ResetPasswordResponseDto>('/auth/reset-password', {
        method: 'POST',
        body: payload,
        skipAuthRefresh: true,
      }),
  });
}

export interface RequestAccountDeletionPayload {
  currentPassword: string;
  confirmation: string;
}

export function useRequestAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RequestAccountDeletionPayload) =>
      apiFetch<AccountDeletionStatusDto>('/account/deletion', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });
}

export function useCancelAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      apiFetch<AccountDeletionStatusDto>('/account/deletion/cancel', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });
}

export const ONBOARDING_QUERY_KEY = ['users', 'me', 'onboarding'] as const;

export function useOnboardingStatus() {
  return useQuery({
    queryKey: ONBOARDING_QUERY_KEY,
    queryFn: () => apiFetch<OnboardingStatusDto>('/users/me/onboarding'),
  });
}

export function useDismissOnboarding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<OnboardingStatusDto>('/users/me/onboarding/dismiss', {
        method: 'POST',
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(ONBOARDING_QUERY_KEY, data);
    },
  });
}
