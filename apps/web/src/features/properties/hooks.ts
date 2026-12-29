'use client';

import type {
  PaginatedResponse,
  PropertyDetailDto,
  PropertyDto,
  PropertyStatus,
  PropertyType,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import { ONBOARDING_QUERY_KEY } from '@/features/auth/hooks';
import { BILLING_KEYS } from '@/features/billing/hooks';

export interface ListPropertiesParams {
  status?: 'ACTIVE' | 'ARCHIVED' | 'ALL';
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useProperties(params: ListPropertiesParams = {}) {
  return useQuery({
    queryKey: ['properties', params],
    queryFn: () =>
      apiFetch<PaginatedResponse<PropertyDto>>(
        `/properties${buildQueryString({ ...params })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePropertyDetail(propertyId: string) {
  return useQuery({
    queryKey: ['properties', 'detail', propertyId],
    queryFn: () => apiFetch<PropertyDetailDto>(`/properties/${propertyId}`),
    enabled: Boolean(propertyId),
  });
}

export interface UpsertPropertyPayload {
  name: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  district?: string | null;
  description?: string | null;
  status?: PropertyStatus;
}

export function useCreateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertPropertyPayload) =>
      apiFetch<PropertyDto>('/properties', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UpsertPropertyPayload>;
    }) =>
      apiFetch<PropertyDto>(`/properties/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useArchiveProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<PropertyDto>(`/properties/${id}/archive`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useRestoreProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<PropertyDto>(`/properties/${id}/restore`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}
