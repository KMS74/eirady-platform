'use client';

import type {
  PaginatedResponse,
  UnitAdministrativeStatus,
  UnitDetailDto,
  UnitDto,
  UnitOccupancyStatus,
  UnitType,
} from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';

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
    },
  });
}
