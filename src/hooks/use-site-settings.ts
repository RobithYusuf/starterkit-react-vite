import { useOne } from '@refinedev/core';
import { DEFAULT_GENERAL_SETTINGS } from '@/lib/demo-db';
import type { PublicSettings } from '@/types';

/** Public branding, readable before sign-in. Falls back to defaults while loading or offline. */
export function useSiteSettings(): PublicSettings {
  const { result } = useOne<PublicSettings>({
    resource: 'settings',
    id: 'public',
    queryOptions: { staleTime: 5 * 60_000 },
    errorNotification: false,
  });
  return { ...DEFAULT_GENERAL_SETTINGS, ...result };
}
