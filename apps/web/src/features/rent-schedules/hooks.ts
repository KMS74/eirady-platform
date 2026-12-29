'use client';

import type {
  PaginatedResponseWithSummary,
  RentScheduleAllocationsResponseDto,
  RentScheduleDto,
  RentScheduleHistoryResponseDto,
  RentSchedulePaymentRollbackMode,
  RentSchedulesListSummaryDto,
  RentScheduleStatus,
  RollbackRentSchedulePaymentResponseDto,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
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

export function useRentSchedules(
  params: ListRentSchedulesParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['rent-schedules', params],
    queryFn: () =>
      apiFetch<
        PaginatedResponseWithSummary<
          RentScheduleDto,
          RentSchedulesListSummaryDto
        >
      >(`/rent-schedules${buildQueryString({ ...params })}`),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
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

export function useRentScheduleHistory(scheduleId: string | null) {
  return useQuery({
    queryKey: ['rent-schedules', 'history', scheduleId],
    queryFn: () =>
      apiFetch<RentScheduleHistoryResponseDto>(
        `/rent-schedules/${scheduleId}/history`,
      ),
    enabled: Boolean(scheduleId),
  });
}

export function useRollbackRentSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      auditLogId,
      reason,
    }: {
      id: string;
      auditLogId?: string;
      reason: string;
    }) =>
      apiFetch<RentScheduleDto>(`/rent-schedules/${id}/rollback`, {
        method: 'POST',
        body: {
          ...(auditLogId ? { auditLogId } : {}),
          reason,
        },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useRentScheduleAllocations(scheduleId: string | null) {
  return useQuery({
    queryKey: ['rent-schedules', 'allocations', scheduleId],
    queryFn: () =>
      apiFetch<RentScheduleAllocationsResponseDto>(
        `/rent-schedules/${scheduleId}/allocations`,
      ),
    enabled: Boolean(scheduleId),
  });
}

export function useRollbackRentSchedulePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      mode,
      allocationIds,
      reason,
    }: {
      id: string;
      mode: RentSchedulePaymentRollbackMode;
      allocationIds?: string[];
      reason: string;
    }) =>
      apiFetch<RollbackRentSchedulePaymentResponseDto>(
        `/rent-schedules/${id}/rollback-payment`,
        {
          method: 'POST',
          body: {
            mode,
            ...(allocationIds && allocationIds.length > 0
              ? { allocationIds }
              : {}),
            reason,
          },
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rent-schedules'] });
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['leases'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['tenants'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['report'] });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
