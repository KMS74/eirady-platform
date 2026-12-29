import { BadRequestException } from '@nestjs/common';
import {
  MAX_ATTACHMENT_SIZE_BYTES,
  validateAttachmentBuffer,
} from './file-validator.js';

describe('validateAttachmentBuffer', () => {
  it('accepts valid PDF, JPEG, PNG, and WEBP magic-byte headers', () => {
    const pdfBuf = Buffer.from('%PDF-1.7\n1 0 obj', 'ascii');
    expect(validateAttachmentBuffer(pdfBuf, 'contract.pdf')).toEqual({
      detectedMimeType: 'application/pdf',
      extension: 'pdf',
      sanitizedOriginalName: 'contract.pdf',
    });

    const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(validateAttachmentBuffer(jpgBuf, 'receipt.jpg').detectedMimeType).toBe(
      'image/jpeg',
    );

    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    expect(validateAttachmentBuffer(pngBuf, 'scan.png').detectedMimeType).toBe(
      'image/png',
    );

    const webpBuf = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from('WEBP', 'ascii'),
    ]);
    expect(validateAttachmentBuffer(webpBuf, 'photo.webp').detectedMimeType).toBe(
      'image/webp',
    );
  });

  it('rejects spoofed extensions with non-matching magic bytes', () => {
    const spoofedHtml = Buffer.from('<html><script>alert(1)</script></html>');
    expect(() => validateAttachmentBuffer(spoofedHtml, 'contract.pdf')).toThrow(
      BadRequestException,
    );
  });

  it('rejects empty and oversized buffers', () => {
    expect(() => validateAttachmentBuffer(Buffer.alloc(0), 'empty.pdf')).toThrow(
      BadRequestException,
    );

    const huge = Buffer.alloc(MAX_ATTACHMENT_SIZE_BYTES + 1, 0x25);
    expect(() => validateAttachmentBuffer(huge, 'huge.pdf')).toThrow(
      BadRequestException,
    );
  });
});
