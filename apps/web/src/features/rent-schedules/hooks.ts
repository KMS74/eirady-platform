'use client';

import type {
  PaginatedResponse,
  RentScheduleDto,
  RentScheduleStatus,
} from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';

export interface ListRentSchedulesParams {
  leaseId?: string;
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  status?: RentScheduleStatus;
  overdueOnly?: boolean;
  fromDueDate?: string;
  toDueDate?: string;
  page?: number;
  limit?: number;
}

export function useRentSchedules(params: ListRentSchedulesParams = {}) {
  return useQuery({
    queryKey: ['rent-schedules', params],
    queryFn: () =>
      apiFetch<PaginatedResponse<RentScheduleDto>>(
        `/rent-schedules${buildQueryString({ ...params })}`,
      ),
  });
}

export function useUpdateRentSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        dueDate?: string;
        amountDue?: number;
        notes?: string | null;
        reason: string;
      };
    }) =>
      apiFetch<RentScheduleDto>(`/rent-schedules/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}

export function useVoidRentSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch<RentScheduleDto>(`/rent-schedules/${id}/void`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}
