'use client';

import type {
  DeleteUnitResponseDto,
  DuplicateUnitsResponseDto,
  PaginatedResponse,
  UnitAdministrativeStatus,
  UnitDetailDto,
  UnitDto,
  UnitOccupancyStatus,
  UnitType,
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

export interface ListUnitsParams {
  propertyId?: string;
  occupancyStatus?: UnitOccupancyStatus;
  administrativeStatus?: UnitAdministrativeStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export function useUnits(params: ListUnitsParams = {}) {
  return useQuery({
    queryKey: ['units', params],
    queryFn: () =>
      apiFetch<PaginatedResponse<UnitDto>>(
        `/units${buildQueryString({ ...params })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useUnitDetail(unitId: string) {
  return useQuery({
    queryKey: ['units', 'detail', unitId],
    queryFn: () => apiFetch<UnitDetailDto>(`/units/${unitId}`),
    enabled: Boolean(unitId),
  });
}

export interface CreateUnitPayload {
  propertyId: string;
  unitNumber: string;
  floor?: string;
  unitType: UnitType;
  areaSqm?: number;
  notes?: string;
  administrativeStatus?: UnitAdministrativeStatus;
}

export interface UpdateUnitPayload {
  unitNumber?: string;
  floor?: string | null;
  unitType?: UnitType;
  areaSqm?: number | null;
  notes?: string | null;
  administrativeStatus?: UnitAdministrativeStatus;
}

export interface DuplicateUnitCopyInput {
  unitNumber: string;
  floor?: string | null;
}

export interface DuplicateUnitPayload {
  copies?: DuplicateUnitCopyInput[];
  unitNumbers?: string[];
  propertyId?: string;
  floor?: string | null;
}

export function useCreateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUnitPayload) =>
      apiFetch<UnitDto>('/units', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useUpdateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateUnitPayload;
    }) =>
      apiFetch<UnitDto>(`/units/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useDuplicateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: DuplicateUnitPayload;
    }) =>
      apiFetch<DuplicateUnitsResponseDto>(`/units/${id}/duplicate`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}

export function useDeleteUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteUnitResponseDto>(`/units/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BILLING_KEYS.entitlements });
    },
  });
}
