export const VALIDATION_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  EMAIL_MIN: 3,
  EMAIL_MAX: 254,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  DISPLAY_NAME_MAX: 100,
  PHOTO_URL_MAX: 1000,
  COLLECTION_TITLE_MAX: 120,
  COLLECTION_DESC_MAX: 600,
  URL_MIN: 8,
  URL_MAX: 2000,
  HTTPS_PATTERN: /^https:\/\/.+/,
  MEDIA_TITLE_MAX: 160,
  MEDIA_DESC_MAX: 1000,
  STORAGE_PATH_MAX: 512,
  FILE_NAME_MAX: 255,
  MIME_TYPE_MAX: 128,
  MAX_FILE_SIZE_BYTES: 100 * 1024 * 1024, // 100 MB per uploaded file
  MAX_COLLABORATORS: 25,
} as const;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return (
    normalized.length >= VALIDATION_LIMITS.EMAIL_MIN &&
    normalized.length <= VALIDATION_LIMITS.EMAIL_MAX &&
    VALIDATION_LIMITS.EMAIL_PATTERN.test(normalized)
  );
}

export function isValidHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (
    trimmed.length < VALIDATION_LIMITS.URL_MIN ||
    trimmed.length > VALIDATION_LIMITS.URL_MAX ||
    !VALIDATION_LIMITS.HTTPS_PATTERN.test(trimmed)
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function inferMediaType(
  fileNameOrUrl: string,
  mimeType?: string
): 'image' | 'video' | 'other' {
  const cleanMime = (mimeType || '').toLowerCase();
  if (cleanMime.startsWith('image/')) return 'image';
  if (cleanMime.startsWith('video/')) return 'video';

  const cleanPath = fileNameOrUrl.split('?')[0].split('#')[0].toLowerCase();
  const extMatch = cleanPath.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';

  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'avif', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)) {
    return 'video';
  }
  return 'other';
}

export function inferMimeType(fileNameOrUrl: string, mediaType: 'image' | 'video' | 'other'): string {
  const cleanPath = fileNameOrUrl.split('?')[0].split('#')[0].toLowerCase();
  const extMatch = cleanPath.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';

  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    avif: 'image/avif',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    pdf: 'application/pdf',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    zip: 'application/zip',
    raw: 'application/octet-stream',
    dng: 'image/x-adobe-dng',
  };

  if (ext && map[ext]) return map[ext];
  if (mediaType === 'image') return 'image/jpeg';
  if (mediaType === 'video') return 'video/mp4';
  return 'application/octet-stream';
}

export function extractFileNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split('/').filter(Boolean).pop() || 'media-asset';
    const decoded = decodeURIComponent(segment).replace(/[^a-zA-Z0-9._-]/g, '_');
    return decoded.slice(0, VALIDATION_LIMITS.FILE_NAME_MAX) || 'media-asset';
  } catch {
    return 'media-asset';
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'External';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return `${val >= 100 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}
