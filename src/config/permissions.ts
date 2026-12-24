/**
 * Single source of truth for authorization. Add a resource here and it shows up
 * in the role editor, the route guards and the navigation automatically.
 */
export const PERMISSION_GROUPS = [
  { resource: 'dashboard', label: 'Dashboard', actions: ['view'] },
  { resource: 'users', label: 'Users', actions: ['view', 'create', 'update', 'delete'] },
  { resource: 'roles', label: 'Roles', actions: ['view', 'create', 'update', 'delete'] },
  { resource: 'settings', label: 'Settings', actions: ['view', 'update'] },
] as const;

export type PermissionAction = 'view' | 'create' | 'update' | 'delete';

/** `resource.action`, for example `users.update`. */
export type Permission = {
  [G in (typeof PERMISSION_GROUPS)[number] as G['resource']]: `${G['resource']}.${G['actions'][number]}`;
}[(typeof PERMISSION_GROUPS)[number]['resource']];

/** Grants everything, including permissions that are added later. */
export const WILDCARD_PERMISSION = '*';

export const SUPER_ADMIN_ROLE = 'super-admin';

/** Built-in roles that can be neither renamed nor deleted. */
export const SYSTEM_ROLES: readonly string[] = [SUPER_ADMIN_ROLE, 'admin', 'user'];

export const ALL_PERMISSIONS: readonly Permission[] = PERMISSION_GROUPS.flatMap((group) =>
  group.actions.map((action) => `${group.resource}.${action}` as Permission),
);

/** Maps Refine's action names to the permission suffix. */
const REFINE_ACTIONS: Record<string, PermissionAction> = {
  list: 'view',
  show: 'view',
  view: 'view',
  create: 'create',
  clone: 'create',
  edit: 'update',
  update: 'update',
  delete: 'delete',
};

export function hasPermission(granted: readonly string[], required: string): boolean {
  return granted.includes(WILDCARD_PERMISSION) || granted.includes(required);
}

/** Nobody may manage people or hand out roles that can do more than they can. */
export function coversPermissions(granted: readonly string[], other: readonly string[]): boolean {
  return other.every((permission) => hasPermission(granted, permission));
}

/** Unknown resources and actions are denied. */
export function canPerform(
  granted: readonly string[],
  resource: string | undefined,
  action: string,
): boolean {
  const suffix = REFINE_ACTIONS[action];
  return Boolean(resource && suffix) && hasPermission(granted, `${resource}.${suffix}`);
}
