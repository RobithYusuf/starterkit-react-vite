import type { ResourceProps } from '@refinedev/core';

/** Refine resources. Names must match `permissions.ts` and the backend endpoints. */
export const RESOURCES: ResourceProps[] = [
  { name: 'dashboard', list: '/' },
  {
    name: 'users',
    list: '/users',
    create: '/users/create',
    edit: '/users/edit/:id',
    show: '/users/show/:id',
  },
  {
    name: 'roles',
    list: '/roles',
    create: '/roles/create',
    edit: '/roles/edit/:id',
  },
  { name: 'settings', list: '/settings' },
];
