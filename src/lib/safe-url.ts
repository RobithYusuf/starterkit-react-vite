import { env } from '@/config/env';

const RASTER_DATA_URL = /^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;

/** Rejects `javascript:`, `data:` and other schemes that must never reach an href. */
export function isSafeLink(value: string): boolean {
  try {
    const { protocol } = new URL(value, window.location.origin);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(protocol);
  } catch {
    return false;
  }
}

/**
 * Turns a stored image reference into a URL that is safe for `<img src>`.
 * Root-relative paths are served by the backend. Returns `''` when unusable.
 */
export function resolveImageUrl(value: string | null | undefined): string {
  if (!value) return '';
  if (RASTER_DATA_URL.test(value)) return value;
  try {
    const url = new URL(value, `${env.backendUrl}/`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

/**
 * Validates a "return to" path from the query string. Only same-origin paths
 * survive, which prevents open redirects such as `?next=//evil.example`.
 */
export function safeInternalPath(value: string | null | undefined): string | null {
  // Browsers drop control characters and treat `\` as `/`, so reject both up front.
  // eslint-disable-next-line no-control-regex
  if (!value || !value.startsWith('/') || /[\\\u0000-\u001f]/.test(value)) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
