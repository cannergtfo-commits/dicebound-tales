// Custom (user-uploaded) hero portraits. Everything stays on the device: the image is cropped and
// shrunk in the browser and stored as a small data URL inside the hero record (localStorage).

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // source file limit (~5 MB)
export const PORTRAIT_SIZE = 256; // stored portraits are 256×256
export const MAX_PORTRAIT_CHARS = 100 * 1024; // stored data URL must be under ~100 KB
export const UPLOAD_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const UPLOAD_ACCEPT = UPLOAD_TYPES.join(',');

const DATA_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/** True if the value is a custom portrait we accept (a small base64 image data URL). */
export function isCustomPortrait(p: unknown): p is string {
  return typeof p === 'string' && p.length <= MAX_PORTRAIT_CHARS && DATA_RE.test(p);
}

/** Friendly error for a picked file, or null if it can be processed. */
export function checkUpload(file: { size: number; type: string; name?: string }): string | null {
  if (!file || !file.size) return 'That file looks empty. Try another image.';
  const type = (file.type || '').toLowerCase();
  const ext = (file.name ?? '').toLowerCase().split('.').pop() ?? '';
  const okType = UPLOAD_TYPES.includes(type) || (!type && ['png', 'jpg', 'jpeg', 'webp'].includes(ext));
  if (!okType) return 'Please pick a PNG, JPEG or WebP image.';
  if (file.size > MAX_UPLOAD_BYTES) return `That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Please pick one under 5 MB.`;
  return null;
}

/** Centered square crop of a w×h image: the source rectangle to draw. */
export function squareCrop(w: number, h: number): { sx: number; sy: number; size: number } {
  const size = Math.max(1, Math.min(w, h));
  return { sx: Math.floor((w - size) / 2), sy: Math.floor((h - size) / 2), size };
}

/**
 * Encode with falling quality until the data URL fits the cap. `encode(type, quality)` is the
 * canvas toDataURL call (injected so this logic is testable without a DOM).
 * Returns null if nothing fits.
 */
export function encodeUnderCap(encode: (type: string, quality: number) => string, cap = MAX_PORTRAIT_CHARS): string | null {
  for (const type of ['image/webp', 'image/jpeg']) {
    for (const q of [0.86, 0.78, 0.68, 0.58, 0.48, 0.38]) {
      const url = encode(type, q);
      // browsers without webp encoding silently return PNG: skip to jpeg in that case
      if (!url.startsWith(`data:${type};`)) break;
      if (url.length <= cap) return url;
    }
  }
  return null;
}
