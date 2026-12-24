import type { AccessControlProvider } from '@refinedev/core';
import { canPerform } from '@/config/permissions';
import { authProvider } from './auth';

/**
 * Hides what the user may not do. This is a convenience, not a security
 * boundary: the backend must check every request again.
 */
export const accessControlProvider: AccessControlProvider = {
  can: async ({ resource, action }) => {
    const permissions = ((await authProvider.getPermissions?.()) ?? []) as string[];
    return canPerform(permissions, resource, action)
      ? { can: true }
      : { can: false, reason: 'You do not have permission to do this.' };
  },
};
