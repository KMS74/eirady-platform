import { BadRequestException } from '@nestjs/common';

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ValidatedFileMetadata {
  detectedMimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  extension: 'pdf' | 'jpg' | 'png' | 'webp';
  sanitizedOriginalName: string;
}

export function sanitizeFilename(rawName: string): string {
  const base = rawName
    .replace(/[\r\n\0]/g, '')
    .replace(/[\\/]/g, '_')
    .trim();
  if (base.length === 0) {
    return 'document';
  }
  return base.slice(0, 200);
}

/**
 * Inspects actual magic bytes of an uploaded buffer to prevent MIME spoofing.
 */
export function validateAttachmentBuffer(
  buffer: Buffer,
  originalName: string,
): ValidatedFileMetadata {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('Uploaded file is empty');
  }

  if (buffer.length > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new BadRequestException('File exceeds maximum allowed size of 10 MB');
  }

  const sanitizedOriginalName = sanitizeFilename(originalName);

  // PDF: %PDF- (25 50 44 46 2D)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return {
      detectedMimeType: 'application/pdf',
      extension: 'pdf',
      sanitizedOriginalName,
    };
  }

  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      detectedMimeType: 'image/jpeg',
      extension: 'jpg',
      sanitizedOriginalName,
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {
      detectedMimeType: 'image/png',
      extension: 'png',
      sanitizedOriginalName,
    };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return {
      detectedMimeType: 'image/webp',
      extension: 'webp',
      sanitizedOriginalName,
    };
  }

  throw new BadRequestException(
    'Unsupported file format. Allowed formats: PDF, JPEG, PNG, WEBP',
  );
}
