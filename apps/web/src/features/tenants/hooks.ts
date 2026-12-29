'use client';

import type {
  PaginatedResponse,
  TenantDetailDto,
  TenantDto,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import { ONBOARDING_QUERY_KEY } from '@/features/auth/hooks';

export interface ListTenantsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export function useTenants(params: ListTenantsParams = {}) {
  return useQuery({
    queryKey: ['tenants', params],
    queryFn: () =>
      apiFetch<PaginatedResponse<TenantDto>>(
        `/tenants${buildQueryString({ ...params })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useTenantDetail(tenantId: string) {
  return useQuery({
    queryKey: ['tenants', 'detail', tenantId],
    queryFn: () => apiFetch<TenantDetailDto>(`/tenants/${tenantId}`),
    enabled: Boolean(tenantId),
  });
}

export interface UpsertTenantPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  notes?: string | null;
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertTenantPayload) =>
      apiFetch<TenantDto>('/tenants', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    },
  });
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UpsertTenantPayload>;
    }) =>
      apiFetch<TenantDto>(`/tenants/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}
