const MAX_DIMENSION_PX = 1600;
const COMPRESSION_QUALITY = 0.82;
const SKIP_BELOW_BYTES = 250 * 1024; // 250 KB

/**
 * Compresses large camera photos client-side to <= 1600px longest side (WebP/JPEG)
 * before uploading to S3 so mobile 4G uploads stay fast and storage quota goes further.
 */
export async function compressInspectionPhoto(file: File): Promise<File> {
  if (
    typeof window === 'undefined' ||
    !file.type.startsWith('image/') ||
    file.size <= SKIP_BELOW_BYTES
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), type, COMPRESSION_QUALITY),
      );

    let blob = await toBlob('image/webp');
    let outMime = 'image/webp';
    let outExt = 'webp';

    if (!blob || blob.type !== 'image/webp') {
      blob = await toBlob('image/jpeg');
      outMime = 'image/jpeg';
      outExt = 'jpg';
    }

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'inspection-photo';
    return new File([blob], `${baseName}.${outExt}`, {
      type: outMime,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  }
}
