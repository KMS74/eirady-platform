'use client';

import type {
  DeleteLeaseResponseDto,
  DepositTransactionType,
  LeaseDetailDto,
  LeaseDto,
  LeaseStatus,
  PaginatedResponse,
  PaymentMethod,
  RentEscalationType,
  RentRoundingMode,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import { ONBOARDING_QUERY_KEY } from '@/features/auth/hooks';

export interface ListLeasesParams {
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  status?: LeaseStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export function useLeases(params: ListLeasesParams = {}) {
  return useQuery({
    queryKey: ['leases', params],
    queryFn: () =>
      apiFetch<PaginatedResponse<LeaseDto>>(
        `/leases${buildQueryString({ ...params })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useLeaseDetail(leaseId: string) {
  return useQuery({
    queryKey: ['leases', 'detail', leaseId],
    queryFn: () => apiFetch<LeaseDetailDto>(`/leases/${leaseId}`),
    enabled: Boolean(leaseId),
  });
}

export interface CreateLeasePayload {
  propertyId: string;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  dueDay: number;
  securityDeposit?: number;
  escalationType?: RentEscalationType;
  escalationValue?: number | null;
  escalationIntervalMonths?: number;
  escalationRounding?: RentRoundingMode;
  contractAttachmentId?: string;
  status?: 'DRAFT' | 'ACTIVE';
  notes?: string;
}

function useInvalidateRentalDomain() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['leases'] });
    void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
    void queryClient.invalidateQueries({ queryKey: ['units'] });
    void queryClient.invalidateQueries({ queryKey: ['properties'] });
    void queryClient.invalidateQueries({ queryKey: ['tenants'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['report'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  };
}

export interface UpdateLeasePayload {
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  startDate?: string;
  endDate?: string;
  monthlyRent?: number;
  dueDay?: number;
  securityDeposit?: number;
  escalationType?: RentEscalationType;
  escalationValue?: number | null;
  escalationIntervalMonths?: number;
  escalationRounding?: RentRoundingMode;
  contractAttachmentId?: string | null;
  notes?: string | null;
  reason?: string;
}

export function useUpdateLease() {
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: ({
      leaseId,
      payload,
    }: {
      leaseId: string;
      payload: UpdateLeasePayload;
    }) =>
      apiFetch<LeaseDetailDto>(`/leases/${leaseId}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteLease() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: ({
      leaseId,
      reason,
    }: {
      leaseId: string;
      reason: string;
    }) =>
      apiFetch<DeleteLeaseResponseDto>(`/leases/${leaseId}`, {
        method: 'DELETE',
        body: { reason },
      }),
    onSuccess: (_data, variables) => {
      queryClient.removeQueries({
        queryKey: ['leases', 'detail', variables.leaseId],
      });
      invalidate();
    },
  });
}

export function useCreateLease() {
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: (payload: CreateLeasePayload) =>
      apiFetch<LeaseDetailDto>('/leases', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useActivateLease() {
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: (leaseId: string) =>
      apiFetch<LeaseDetailDto>(`/leases/${leaseId}/activate`, {
        method: 'POST',
      }),
    onSuccess: invalidate,
  });
}

export function useTerminateLease() {
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: ({
      leaseId,
      terminatedAt,
      reason,
    }: {
      leaseId: string;
      terminatedAt: string;
      reason: string;
    }) =>
      apiFetch<LeaseDetailDto>(`/leases/${leaseId}/terminate`, {
        method: 'POST',
        body: { terminatedAt, reason },
      }),
    onSuccess: invalidate,
  });
}

export function useAmendLeaseRent() {
  const invalidate = useInvalidateRentalDomain();
  return useMutation({
    mutationFn: ({
      leaseId,
      effectiveFromPeriodStart,
      newRent,
      reason,
    }: {
      leaseId: string;
      effectiveFromPeriodStart: string;
      newRent: number;
      reason: string;
    }) =>
      apiFetch<LeaseDetailDto>(`/leases/${leaseId}/amend-rent`, {
        method: 'POST',
        body: { effectiveFromPeriodStart, newRent, reason },
      }),
    onSuccess: invalidate,
  });
}

export interface RecordDepositPayload {
  type: DepositTransactionType;
  amount: number;
  transactionDate: string;
  paymentMethod?: PaymentMethod;
  referenceNumber?: string;
  reason?: string;
  attachmentId?: string;
  sourceInspectionId?: string;
}

export function useRecordDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      leaseId,
      payload,
    }: {
      leaseId: string;
      payload: RecordDepositPayload;
    }) =>
      apiFetch<LeaseDetailDto>(`/leases/${leaseId}/deposits`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
      void queryClient.invalidateQueries({ queryKey: ['inspections'] });
    },
  });
}

export function useReverseDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      leaseId,
      depositId,
      reason,
    }: {
      leaseId: string;
      depositId: string;
      reason: string;
    }) =>
      apiFetch<LeaseDetailDto>(
        `/leases/${leaseId}/deposits/${depositId}/reverse`,
        {
          method: 'POST',
          body: { reason },
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
    },
  });
}
