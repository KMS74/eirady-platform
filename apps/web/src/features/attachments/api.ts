import type {
  AttachmentDownloadUrlDto,
  AttachmentDto,
  AttachmentEntityType,
} from '@pms/shared';
import { ApiClientError, apiFetch } from '@/lib/api/client';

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
    try {
      const parsed = (await response.json()) as { message?: string };
      if (parsed.message) {
        message = parsed.message;
      }
    } catch {
      // keep fallback message
    }
    throw new ApiClientError(message, response.status);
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
