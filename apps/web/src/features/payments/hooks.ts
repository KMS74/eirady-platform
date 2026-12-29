'use client';

import type {
  PaginatedResponseWithSummary,
  PaymentAllocationStrategy,
  PaymentDetailDto,
  PaymentDto,
  PaymentMethod,
  PaymentsListSummaryDto,
  TransactionStatus,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import { ONBOARDING_QUERY_KEY } from '@/features/auth/hooks';

export interface ListPaymentsParams {
  leaseId?: string;
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  paymentMethod?: PaymentMethod;
  status?: TransactionStatus;
  hasUnallocatedCredit?: boolean;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function usePayments(params: ListPaymentsParams = {}) {
  return useQuery({
    queryKey: ['payments', params],
    queryFn: () =>
      apiFetch<
        PaginatedResponseWithSummary<PaymentDto, PaymentsListSummaryDto>
      >(`/payments${buildQueryString({ ...params })}`),
    placeholderData: keepPreviousData,
  });
}

export function usePaymentDetail(paymentId: string) {
  return useQuery({
    queryKey: ['payments', 'detail', paymentId],
    queryFn: () => apiFetch<PaymentDetailDto>(`/payments/${paymentId}`),
    enabled: Boolean(paymentId),
  });
}

export interface CreatePaymentPayload {
  leaseId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  receiptAttachmentId?: string;
  idempotencyKey?: string;
  allocationStrategy?: PaymentAllocationStrategy;
  manualAllocations?: Array<{ rentScheduleId: string; amount: number }>;
}

function useInvalidateFinancialQueries() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['payments'] });
    void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
    void queryClient.invalidateQueries({ queryKey: ['leases'] });
    void queryClient.invalidateQueries({ queryKey: ['properties'] });
    void queryClient.invalidateQueries({ queryKey: ['tenants'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['report'] });
  };
}

export function useCreatePayment() {
  const invalidate = useInvalidateFinancialQueries();
  return useMutation({
    mutationFn: (payload: CreatePaymentPayload) =>
      apiFetch<PaymentDetailDto>('/payments', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useAllocatePaymentCredit() {
  const invalidate = useInvalidateFinancialQueries();
  return useMutation({
    mutationFn: ({
      paymentId,
      allocationStrategy,
      manualAllocations,
    }: {
      paymentId: string;
      allocationStrategy: PaymentAllocationStrategy;
      manualAllocations?: Array<{ rentScheduleId: string; amount: number }>;
    }) =>
      apiFetch<PaymentDetailDto>(`/payments/${paymentId}/allocate`, {
        method: 'POST',
        body: { allocationStrategy, manualAllocations },
      }),
    onSuccess: invalidate,
  });
}

export function useReversePayment() {
  const invalidate = useInvalidateFinancialQueries();
  return useMutation({
    mutationFn: ({
      paymentId,
      reason,
    }: {
      paymentId: string;
      reason: string;
    }) =>
      apiFetch<PaymentDetailDto>(`/payments/${paymentId}/reverse`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: invalidate,
  });
}

export function useCreateReceiptShareLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      paymentId,
      expiresInDays,
      regenerate,
    }: {
      paymentId: string;
      expiresInDays?: number;
      regenerate?: boolean;
    }) =>
      apiFetch<PaymentDetailDto>(`/payments/${paymentId}/receipt-share`, {
        method: 'POST',
        body: {
          ...(expiresInDays !== undefined ? { expiresInDays } : {}),
          ...(regenerate !== undefined ? { regenerate } : {}),
        },
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['payments', 'detail', updated.id], updated);
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

export function useRevokeReceiptShareLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      apiFetch<PaymentDetailDto>(`/payments/${paymentId}/receipt-share`, {
        method: 'DELETE',
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['payments', 'detail', updated.id], updated);
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}
