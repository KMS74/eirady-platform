'use client';

import type {
  BillingInterval,
  BillingInvoiceDto,
  CheckoutSessionResponseDto,
  CreateTrialExtensionRequestPayload,
  DecideTrialExtensionPayload,
  EntitlementsDto,
  PlanCode,
  PlansCatalogResponseDto,
  SubscriptionDto,
  TrialExtensionRequestDto,
  TrialExtensionReviewSummaryDto,
} from '@eirady/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export const BILLING_KEYS = {
  catalog: ['billing', 'plans'] as const,
  entitlements: ['billing', 'entitlements'] as const,
  subscription: ['billing', 'subscription'] as const,
  invoices: ['billing', 'invoices'] as const,
  invoice: (id: string) => ['billing', 'invoices', id] as const,
  latestTrialExtension: ['billing', 'trial-extension', 'latest'] as const,
  trialExtensionReview: (token: string) =>
    ['billing', 'trial-extension', 'review', token] as const,
};

export function usePlansCatalog() {
  return useQuery({
    queryKey: BILLING_KEYS.catalog,
    staleTime: 5 * 60_000,
    queryFn: () => apiFetch<PlansCatalogResponseDto>('/billing/plans'),
  });
}

export function useEntitlements(enabled = true) {
  return useQuery({
    queryKey: BILLING_KEYS.entitlements,
    enabled,
    queryFn: () => apiFetch<EntitlementsDto>('/billing/entitlements'),
  });
}

export function useSubscription(enabled = true) {
  return useQuery({
    queryKey: BILLING_KEYS.subscription,
    enabled,
    queryFn: () => apiFetch<SubscriptionDto>('/billing/subscription'),
  });
}

export function useBillingInvoices(enabled = true) {
  return useQuery({
    queryKey: BILLING_KEYS.invoices,
    enabled,
    queryFn: () => apiFetch<BillingInvoiceDto[]>('/billing/invoices'),
  });
}

export function useBillingInvoice(
  invoiceId: string | null,
  options?: { refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: BILLING_KEYS.invoice(invoiceId ?? ''),
    enabled: Boolean(invoiceId),
    ...(options?.refetchInterval !== undefined
      ? { refetchInterval: options.refetchInterval }
      : {}),
    queryFn: () =>
      apiFetch<BillingInvoiceDto>(`/billing/invoices/${invoiceId}`),
  });
}

export function useStartCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      plan: Exclude<PlanCode, 'FREE'>;
      interval: BillingInterval;
      replacePending?: boolean;
    }) =>
      apiFetch<CheckoutSessionResponseDto>('/billing/checkout', {
        method: 'POST',
        body: input,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.invoices });
    },
  });
}

export function useCancelPendingInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invoiceId: string) =>
      apiFetch<BillingInvoiceDto>(`/billing/invoices/${invoiceId}/cancel`, {
        method: 'POST',
      }),
    onSuccess: (invoice) => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.invoices });
      void queryClient.invalidateQueries({
        queryKey: BILLING_KEYS.invoice(invoice.id),
      });
    },
  });
}

export function useCancelSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<SubscriptionDto>('/billing/cancel', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.subscription });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useResumeSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<SubscriptionDto>('/billing/resume', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.subscription });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useCompleteMockCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      invoiceId: string;
      success?: boolean;
      methodType?: 'card' | 'wallet' | 'kiosk';
    }) =>
      apiFetch<{ subscription: SubscriptionDto; invoice: BillingInvoiceDto }>(
        '/billing/mock/complete',
        {
          method: 'POST',
          body: input,
        },
      ),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.subscription });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.invoices });
      void queryClient.invalidateQueries({
        queryKey: BILLING_KEYS.invoice(data.invoice.id),
      });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useSimulateExpiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<SubscriptionDto>('/billing/mock/simulate-expiry', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.subscription });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
      void queryClient.invalidateQueries({
        queryKey: BILLING_KEYS.latestTrialExtension,
      });
    },
  });
}

export function useLatestTrialExtensionRequest(enabled = true) {
  return useQuery({
    queryKey: BILLING_KEYS.latestTrialExtension,
    enabled,
    queryFn: () =>
      apiFetch<TrialExtensionRequestDto | null>(
        '/billing/trial-extension-request/latest',
      ),
  });
}

export function useRequestTrialExtension() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTrialExtensionRequestPayload) =>
      apiFetch<TrialExtensionRequestDto>('/billing/trial-extension-request', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: BILLING_KEYS.latestTrialExtension,
      });
    },
  });
}

export function useTrialExtensionReview(token: string | null) {
  return useQuery({
    queryKey: BILLING_KEYS.trialExtensionReview(token ?? ''),
    enabled: Boolean(token),
    retry: false,
    queryFn: () =>
      apiFetch<TrialExtensionReviewSummaryDto>(
        `/billing/trial-extension-requests/review?token=${encodeURIComponent(token ?? '')}`,
      ),
  });
}

export function useDecideTrialExtension() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: DecideTrialExtensionPayload) =>
      apiFetch<TrialExtensionReviewSummaryDto>(
        '/billing/trial-extension-requests/review',
        {
          method: 'POST',
          body: payload,
        },
      ),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(
        BILLING_KEYS.trialExtensionReview(variables.token),
        data,
      );
    },
  });
}
