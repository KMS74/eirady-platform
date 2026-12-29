import type {
  ApiErrorEntitlementMeta,
  AttachmentDownloadUrlDto,
  AttachmentDto,
  AttachmentEntityType,
  DeleteAttachmentResponseDto,
} from '@eirady/shared';
import { ApiClientError, apiFetch } from '@/lib/api/client';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export async function uploadAttachmentFile(
  entityType: AttachmentEntityType,
  file: File,
): Promise<AttachmentDto> {
  const formData = new FormData();
  formData.append('entityType', entityType);
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/attachments/upload`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  if (!response.ok) {
    let message = `Upload failed (${response.status})`;
    let parsed:
      | {
          message?: string;
          code?: string;
          entitlement?: ApiErrorEntitlementMeta;
        }
      | undefined;

    try {
      parsed = (await response.json()) as typeof parsed;
      if (parsed?.message) {
        message = parsed.message;
      }
    } catch {
      // keep fallback message
    }

    if (response.status === 402) {
      openUpgradeDialog({
        code: parsed?.code,
        message,
        entitlement: parsed?.entitlement,
      });
    }

    throw new ApiClientError(
      message,
      response.status,
      undefined,
      parsed?.code,
      parsed?.entitlement,
    );
  }

  return (await response.json()) as AttachmentDto;
}

export async function fetchAttachmentDownloadUrl(
  attachmentId: string,
): Promise<AttachmentDownloadUrlDto> {
  return apiFetch<AttachmentDownloadUrlDto>(
    `/attachments/${attachmentId}/download-url`,
  );
}

export async function deleteAttachmentFile(
  attachmentId: string,
): Promise<DeleteAttachmentResponseDto> {
  return apiFetch<DeleteAttachmentResponseDto>(
    `/attachments/${attachmentId}`,
    { method: 'DELETE' },
  );
}
