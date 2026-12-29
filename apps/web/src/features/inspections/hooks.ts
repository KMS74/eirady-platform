'use client';

import {
  AttachmentEntityType,
  type DeleteInspectionResponseDto,
  type InspectionComparisonResponseDto,
  type InspectionType,
  type ItemCondition,
  type LeaseInspectionsResponseDto,
  type UnitInspectionDetailDto,
} from '@eirady/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadAttachmentFile } from '@/features/attachments/api';
import { apiFetch } from '@/lib/api/client';
import { compressInspectionPhoto } from './image-compression';

export interface CreateInspectionPayload {
  type: InspectionType;
  inspectedAt?: string;
  electricityMeter?: number | null;
  waterMeter?: number | null;
  gasMeter?: number | null;
  electricityCardBalance?: number | null;
  waterCardBalance?: number | null;
  gasCardBalance?: number | null;
  electricityCardHandedOver?: boolean | null;
  waterCardHandedOver?: boolean | null;
  gasCardHandedOver?: boolean | null;
  keysCount?: number | null;
  generalNotes?: string | null;
  cloneFromPreviousUnitInspection?: boolean;
}

export interface UpdateInspectionPayload {
  inspectedAt?: string;
  electricityMeter?: number | null;
  waterMeter?: number | null;
  gasMeter?: number | null;
  electricityCardBalance?: number | null;
  waterCardBalance?: number | null;
  gasCardBalance?: number | null;
  electricityCardHandedOver?: boolean | null;
  waterCardHandedOver?: boolean | null;
  gasCardHandedOver?: boolean | null;
  keysCount?: number | null;
  generalNotes?: string | null;
}

export interface UpsertInspectionItemPayload {
  areaKey: string;
  label: string;
  condition: ItemCondition;
  notes?: string | null;
  quantity?: number | null;
  room?: string | null;
  estimatedRepairCost?: number | null;
  sortOrder: number;
}

function useInvalidateInspections() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['inspections'] });
    void queryClient.invalidateQueries({ queryKey: ['leases'] });
    void queryClient.invalidateQueries({ queryKey: ['billing', 'entitlements'] });
  };
}

export function useLeaseInspections(leaseId: string) {
  return useQuery({
    queryKey: ['inspections', 'lease', leaseId],
    queryFn: () =>
      apiFetch<LeaseInspectionsResponseDto>(`/leases/${leaseId}/inspections`),
    enabled: Boolean(leaseId),
  });
}

export function useInspectionDetail(inspectionId: string) {
  return useQuery({
    queryKey: ['inspections', 'detail', inspectionId],
    queryFn: () =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}`),
    enabled: Boolean(inspectionId),
  });
}

export function useInspectionComparison(leaseId: string) {
  return useQuery({
    queryKey: ['inspections', 'comparison', leaseId],
    queryFn: () =>
      apiFetch<InspectionComparisonResponseDto>(
        `/leases/${leaseId}/inspections/comparison`,
      ),
    enabled: Boolean(leaseId),
  });
}

export function useCreateInspection() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      leaseId,
      payload,
    }: {
      leaseId: string;
      payload: CreateInspectionPayload;
    }) =>
      apiFetch<UnitInspectionDetailDto>(`/leases/${leaseId}/inspections`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateInspection() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      inspectionId,
      payload,
    }: {
      inspectionId: string;
      payload: UpdateInspectionPayload;
    }) =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useUpsertInspectionItems() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      inspectionId,
      items,
    }: {
      inspectionId: string;
      items: UpsertInspectionItemPayload[];
    }) =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}/items`, {
        method: 'PUT',
        body: { items },
      }),
    onSuccess: invalidate,
  });
}

export function useUploadInspectionPhotos() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: async ({
      inspectionId,
      files,
      inspectionItemId,
    }: {
      inspectionId: string;
      files: File[];
      inspectionItemId?: string | null;
    }) => {
      let latest: UnitInspectionDetailDto | null = null;
      for (const file of files) {
        const prepared = await compressInspectionPhoto(file);
        const uploaded = await uploadAttachmentFile(
          AttachmentEntityType.INSPECTION,
          prepared,
        );
        latest = await apiFetch<UnitInspectionDetailDto>(
          `/inspections/${inspectionId}/photos`,
          {
            method: 'POST',
            body: {
              attachmentId: uploaded.id,
              ...(inspectionItemId ? { inspectionItemId } : {}),
            },
          },
        );
      }
      return latest;
    },
    onSuccess: invalidate,
  });
}

export function useRemoveInspectionPhoto() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      inspectionId,
      attachmentId,
    }: {
      inspectionId: string;
      attachmentId: string;
    }) =>
      apiFetch<UnitInspectionDetailDto>(
        `/inspections/${inspectionId}/photos/${attachmentId}`,
        { method: 'DELETE' },
      ),
    onSuccess: invalidate,
  });
}

export function useFinalizeInspection() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: (inspectionId: string) =>
      apiFetch<UnitInspectionDetailDto>(
        `/inspections/${inspectionId}/finalize`,
        { method: 'POST' },
      ),
    onSuccess: invalidate,
  });
}

export function useReopenInspection() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      inspectionId,
      reason,
    }: {
      inspectionId: string;
      reason: string;
    }) =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}/reopen`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: invalidate,
  });
}

export function useCreateInspectionAddendum() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: async ({
      inspectionId,
      note,
      files = [],
    }: {
      inspectionId: string;
      note: string;
      files?: File[];
    }) => {
      const attachmentIds: string[] = [];
      for (const file of files) {
        const prepared = await compressInspectionPhoto(file);
        const uploaded = await uploadAttachmentFile(
          AttachmentEntityType.INSPECTION,
          prepared,
        );
        attachmentIds.push(uploaded.id);
      }
      return apiFetch<UnitInspectionDetailDto>(
        `/inspections/${inspectionId}/addendums`,
        {
          method: 'POST',
          body: {
            note,
            ...(attachmentIds.length > 0 ? { attachmentIds } : {}),
          },
        },
      );
    },
    onSuccess: invalidate,
  });
}

export function useCreateInspectionShareLink() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: ({
      inspectionId,
      expiresInDays = 14,
    }: {
      inspectionId: string;
      expiresInDays?: number;
    }) =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}/share`, {
        method: 'POST',
        body: { expiresInDays },
      }),
    onSuccess: invalidate,
  });
}

export function useRevokeInspectionShareLink() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: (inspectionId: string) =>
      apiFetch<UnitInspectionDetailDto>(`/inspections/${inspectionId}/share`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteInspection() {
  const invalidate = useInvalidateInspections();
  return useMutation({
    mutationFn: (inspectionId: string) =>
      apiFetch<DeleteInspectionResponseDto>(`/inspections/${inspectionId}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });
}
