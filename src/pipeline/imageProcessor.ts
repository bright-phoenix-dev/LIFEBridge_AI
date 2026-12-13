import {
  MAX_IMAGE_BASE64_LENGTH,
  MAX_IMAGE_DIMENSION,
  type ProcessedImage,
} from '../schemas/incidentInput.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB raw upload guard
const JPEG_QUALITY = 0.78;

/** Typed error codes returned by image processing. */
export type ImageProcessErrorCode = 'invalidImageType' | 'imageTooLarge' | 'imageUnreadable';

/** Error thrown when a user image cannot be safely processed. */
export class ImageProcessError extends Error {
  public readonly code: ImageProcessErrorCode;

  public constructor(code: ImageProcessErrorCode) {
    super(code);
    this.name = 'ImageProcessError';
    this.code = code;
  }
}

/** Computes downscaled integer dimensions keeping aspect ratio <= 1280px. */
export function computeTargetDimensions(
  width: number,
  height: number,
  maxDimension: number = MAX_IMAGE_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    throw new ImageProcessError('imageUnreadable');
  }
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageProcessError('imageUnreadable'));
    img.src = objectUrl;
  });
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Validates an uploaded image, strips all EXIF/GPS metadata by re-encoding
 * through an HTML canvas to JPEG, downscales to <= 1280px, and releases the
 * original object URL immediately so originals are never stored.
 */
export async function processImageFile(file: File): Promise<ProcessedImage> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new ImageProcessError('invalidImageType');
  }
  if (file.size === 0 || file.size > MAX_RAW_FILE_BYTES) {
    throw new ImageProcessError(file.size === 0 ? 'imageUnreadable' : 'imageTooLarge');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const { width, height } = computeTargetDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
    );

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ImageProcessError('imageUnreadable');

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');

    if (!base64 || base64.length > MAX_IMAGE_BASE64_LENGTH) {
      throw new ImageProcessError('imageTooLarge');
    }

    return {
      id: generateId(),
      mimeType: 'image/jpeg',
      dataBase64: base64,
      width,
      height,
      sizeBytes: Math.floor((base64.length * 3) / 4),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
