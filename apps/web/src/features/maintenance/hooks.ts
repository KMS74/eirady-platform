'use client';

import {
  AttachmentEntityType,
  type CostBearer,
  type DeleteMaintenanceResponseDto,
  type ExpenseCategory,
  type MaintenanceCategory,
  type MaintenanceListSummaryDto,
  type MaintenancePriority,
  type MaintenanceRequestDetailDto,
  type MaintenanceRequestSummaryDto,
  type MaintenanceStatus,
  type PaginatedResponseWithSummary,
  type PaymentMethod,
} from '@eirady/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadAttachmentFile } from '@/features/attachments/api';
import { compressInspectionPhoto } from '@/features/inspections/image-compression';
import { apiFetch } from '@/lib/api/client';

export interface MaintenanceListParams {
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  category?: MaintenanceCategory;
  propertyId?: string;
  unitId?: string;
  leaseId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateMaintenancePayload {
  propertyId: string;
  unitId?: string | null;
  leaseId?: string | null;
  sourceInspectionItemId?: string | null;
  title: string;
  description?: string | null;
  category?: MaintenanceCategory;
  priority?: MaintenancePriority;
  costBearer?: CostBearer;
  estimatedCost?: number | null;
  vendor?: string | null;
  reportedAt?: string;
  markUnitMaintenance?: boolean;
  files?: File[];
}

export interface UpdateMaintenancePayload {
  title?: string;
  description?: string | null;
  category?: MaintenanceCategory;
  priority?: MaintenancePriority;
  costBearer?: CostBearer;
  estimatedCost?: number | null;
  vendor?: string | null;
  reportedAt?: string;
}

export interface ResolveMaintenancePayload {
  costBearer: CostBearer;
  actualCost?: number | null;
  resolvedAt?: string;
  vendor?: string | null;
  resolutionNotes?: string | null;
  createExpense?: {
    amount: number;
    paymentMethod: PaymentMethod;
    category?: ExpenseCategory;
    description?: string;
  };
  deductFromDeposit?: {
    amount: number;
    reason?: string;
  };
}

function useInvalidateMaintenance() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['maintenance'] });
    void queryClient.invalidateQueries({ queryKey: ['inspections'] });
    void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    void queryClient.invalidateQueries({ queryKey: ['leases'] });
    void queryClient.invalidateQueries({ queryKey: ['units'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
    void queryClient.invalidateQueries({ queryKey: ['billing', 'entitlements'] });
  };
}

export function useMaintenanceList(params: MaintenanceListParams = {}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.priority) qs.set('priority', params.priority);
  if (params.category) qs.set('category', params.category);
  if (params.propertyId) qs.set('propertyId', params.propertyId);
  if (params.unitId) qs.set('unitId', params.unitId);
  if (params.leaseId) qs.set('leaseId', params.leaseId);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const queryString = qs.toString();

  return useQuery({
    queryKey: ['maintenance', 'list', params],
    queryFn: () =>
      apiFetch<
        PaginatedResponseWithSummary<
          MaintenanceRequestSummaryDto,
          MaintenanceListSummaryDto
        >
      >(`/maintenance${queryString ? `?${queryString}` : ''}`),
  });
}

export function useMaintenanceDetail(id: string) {
  return useQuery({
    queryKey: ['maintenance', 'detail', id],
    queryFn: () =>
      apiFetch<MaintenanceRequestDetailDto>(`/maintenance/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateMaintenance() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: async (payload: CreateMaintenancePayload) => {
      const { files = [], ...rest } = payload;
      const attachmentIds: string[] = [];
      for (const file of files) {
        const prepared = await compressInspectionPhoto(file);
        const uploaded = await uploadAttachmentFile(
          AttachmentEntityType.MAINTENANCE,
          prepared,
        );
        attachmentIds.push(uploaded.id);
      }
      return apiFetch<MaintenanceRequestDetailDto>('/maintenance', {
        method: 'POST',
        body: {
          ...rest,
          ...(attachmentIds.length > 0 ? { attachmentIds } : {}),
        },
      });
    },
    onSuccess: invalidate,
  });
}

export function useUpdateMaintenance() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateMaintenancePayload;
    }) =>
      apiFetch<MaintenanceRequestDetailDto>(`/maintenance/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useTransitionMaintenanceStatus() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: MaintenanceStatus;
      notes?: string;
    }) =>
      apiFetch<MaintenanceRequestDetailDto>(`/maintenance/${id}/status`, {
        method: 'POST',
        body: { status, ...(notes?.trim() ? { notes: notes.trim() } : {}) },
      }),
    onSuccess: invalidate,
  });
}

export function useResolveMaintenance() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ResolveMaintenancePayload;
    }) =>
      apiFetch<MaintenanceRequestDetailDto>(`/maintenance/${id}/resolve`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useUploadMaintenancePhotos() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: async ({ id, files }: { id: string; files: File[] }) => {
      let latest: MaintenanceRequestDetailDto | null = null;
      for (const file of files) {
        const prepared = await compressInspectionPhoto(file);
        const uploaded = await uploadAttachmentFile(
          AttachmentEntityType.MAINTENANCE,
          prepared,
        );
        latest = await apiFetch<MaintenanceRequestDetailDto>(
          `/maintenance/${id}/photos`,
          {
            method: 'POST',
            body: { attachmentId: uploaded.id },
          },
        );
      }
      return latest;
    },
    onSuccess: invalidate,
  });
}

export function useRemoveMaintenancePhoto() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: ({
      id,
      attachmentId,
    }: {
      id: string;
      attachmentId: string;
    }) =>
      apiFetch<MaintenanceRequestDetailDto>(
        `/maintenance/${id}/photos/${attachmentId}`,
        { method: 'DELETE' },
      ),
    onSuccess: invalidate,
  });
}

export function useDeleteMaintenance() {
  const invalidate = useInvalidateMaintenance();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteMaintenanceResponseDto>(`/maintenance/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });
}
