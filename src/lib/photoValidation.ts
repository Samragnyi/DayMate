export const PROOF_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;

export const AVATAR_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const PROOF_ALLOWED_EXTENSIONS = /\.(jpg|jpeg|png|webp|heic|heif)$/i;
export const AVATAR_ALLOWED_EXTENSIONS = /\.(jpg|jpeg|png|webp)$/i;

export const PROOF_RAW_MAX_BYTES = 10 * 1024 * 1024;
export const PROOF_COMPRESSED_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_RAW_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_COMPRESSED_MAX_BYTES = 2 * 1024 * 1024;

export function validateImageFile(
  file: File,
  kind: 'proof' | 'avatar' = 'proof'
): { valid: boolean; error?: string } {
  const allowedMimes = kind === 'avatar' ? AVATAR_ALLOWED_MIME_TYPES : PROOF_ALLOWED_MIME_TYPES;
  const allowedExt = kind === 'avatar' ? AVATAR_ALLOWED_EXTENSIONS : PROOF_ALLOWED_EXTENSIONS;
  const maxRawBytes = kind === 'avatar' ? AVATAR_RAW_MAX_BYTES : PROOF_RAW_MAX_BYTES;
  const formatLabel = kind === 'avatar' ? 'JPEG, PNG, or WebP' : 'JPEG, PNG, WebP, or HEIC';
  const maxLabel = kind === 'avatar' ? '5 MB' : '10 MB';

  if (!file || file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }

  const normalizedMime = (file.type || '').toLowerCase();
  const mimeMatches = (allowedMimes as readonly string[]).includes(normalizedMime);
  const extMatches = allowedExt.test(file.name || '');

  // If MIME is present, enforce the allowlist strictly (blocks SVG/GIF/etc. even if renamed).
  if (normalizedMime) {
    if (!mimeMatches) {
      return {
        valid: false,
        error: `Unsupported image type (${normalizedMime}). Please choose a ${formatLabel} photo.`,
      };
    }
  } else if (!extMatches) {
    return {
      valid: false,
      error: `Please choose a valid ${formatLabel} image file.`,
    };
  }

  if (file.size > maxRawBytes) {
    return {
      valid: false,
      error: `Image is ${formatFileSize(file.size)}, which exceeds the ${maxLabel} limit.`,
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function toDateValue(input: unknown): Date | null {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === 'string' || typeof input === 'number') {
    const dt = new Date(input);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (typeof input === 'object') {
    const maybeTs = input as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      const dt = maybeTs.toDate();
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    if (typeof maybeTs.seconds === 'number') {
      const dt = new Date(maybeTs.seconds * 1000);
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
  }
  return null;
}

export function formatTimestampReadable(input: unknown): string {
  const dt = toDateValue(input);
  if (!dt) return '';
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeOnlyReadable(input: unknown): string {
  const dt = toDateValue(input);
  if (!dt) return '';
  return dt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}
