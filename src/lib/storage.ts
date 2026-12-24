import type { ZodType } from 'zod';

/**
 * Reads JSON from web storage and validates it. Returns `null` for anything
 * missing, malformed or tampered with, so callers never crash on bad data.
 */
export function readJson<T>(storage: Storage, key: string, schema: ZodType<T>): T | null {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Returns `false` when storage is full or blocked (private mode, policy). */
export function writeJson(storage: Storage, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
