import { useCan, useList, usePermissions } from '@refinedev/core';
import { coversPermissions } from '@/config/permissions';
import type { Role } from '@/types';

interface RoleOptions {
  /** `false` for people without `roles.view`. */
  canViewRoles: boolean;
  /** Every role name, for filtering. */
  roles: string[];
  /** The roles the signed-in user may give to somebody. */
  assignableRoles: string[];
  /**
   * Whether a role can do more than the signed-in user. `false` as long as that
   * is unknown, for example without `roles.view`. The server has the last word.
   */
  isAboveMe: (role: string) => boolean;
  isLoading: boolean;
  isError: boolean;
}

export function useRoleOptions(): RoleOptions {
  const access = useCan({ resource: 'roles', action: 'list' });
  const { data: permissions } = usePermissions<string[]>({});
  const canViewRoles = access.data?.can === true;

  const { result, query } = useList<Role>({
    resource: 'roles',
    // A large page instead of `mode: 'off'`, which the REST provider ignores.
    pagination: { currentPage: 1, pageSize: 100 },
    sorters: [{ field: 'name', order: 'asc' }],
    queryOptions: { enabled: canViewRoles },
    errorNotification: false,
  });

  const roles = result.data.map((role) => role.name);
  const above = permissions
    ? result.data.filter((role) => !coversPermissions(permissions, role.permissions))
    : [];
  const isAboveMe = (name: string) => above.some((role) => role.name === name);
  return {
    canViewRoles,
    roles,
    assignableRoles: roles.filter((role) => !isAboveMe(role)),
    isAboveMe,
    isLoading: access.isPending || (canViewRoles && query.isPending),
    isError: query.isError,
  };
}
