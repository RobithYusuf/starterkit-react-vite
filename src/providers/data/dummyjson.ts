import type { BaseRecord, CrudFilters, DataProvider } from '@refinedev/core';
import { createPublicClient, itemPath } from '@/lib/http';
import type { User, UserInput } from '@/types';
import { demoDataProvider } from './demo';

/**
 * Example of adapting a third-party API to the app's own types.
 *
 * https://dummyjson.com accepts writes but does not save them, so changes to
 * users disappear on refresh. Roles and settings come from the demo provider.
 */
const API_URL = 'https://dummyjson.com';
const client = createPublicClient(API_URL);

interface DummyUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  image?: string;
  role?: string;
  company?: { name?: string; title?: string };
  address?: { address?: string; city?: string; country?: string };
}

const ROLE_FROM_API: Record<string, string> = { admin: 'admin', moderator: 'editor' };
const ROLE_TO_API: Record<string, string> = { admin: 'admin', editor: 'moderator' };
const SORT_FIELDS: Record<string, string> = { name: 'firstName' };

function toUser(raw: DummyUser): User {
  const { address, city, country } = raw.address ?? {};
  return {
    id: raw.id,
    name: [raw.firstName, raw.lastName].filter(Boolean).join(' '),
    email: raw.email,
    phone: raw.phone ?? null,
    avatar_url: raw.image ?? null,
    role: ROLE_FROM_API[raw.role ?? ''] ?? 'user',
    status: 'active',
    company: raw.company?.name ?? null,
    job_title: raw.company?.title ?? null,
    address: [address, city, country].filter(Boolean).join(', ') || null,
    created_at: null,
  };
}

/** Passwords are left out on purpose: this is somebody else's public API. */
function fromUser(input: UserInput): Record<string, unknown> {
  const [firstName, ...rest] = (input.name ?? '').trim().split(/\s+/);
  return {
    ...(input.name !== undefined && { firstName, lastName: rest.join(' ') }),
    ...(input.email !== undefined && { email: input.email }),
    ...(input.phone !== undefined && { phone: input.phone }),
    ...(input.role !== undefined && { role: ROLE_TO_API[input.role] ?? 'user' }),
  };
}

function findFilter(filters: CrudFilters | undefined, field: string): string | undefined {
  const match = filters?.find((filter) => 'field' in filter && filter.field === field);
  return match?.value ? String(match.value) : undefined;
}

const as = <T>(value: unknown) => value as T;
const isUsers = (resource: string) => resource === 'users';

export const dummyJsonDataProvider: DataProvider = {
  getApiUrl: () => API_URL,

  getList: async <TData extends BaseRecord>(params: Parameters<DataProvider['getList']>[0]) => {
    if (!isUsers(params.resource)) return demoDataProvider.getList<TData>(params);

    const { currentPage = 1, pageSize = 10 } = params.pagination ?? {};
    const search = findFilter(params.filters, 'search');
    const role = findFilter(params.filters, 'role');
    const [sorter] = params.sorters ?? [];

    // The API can search or filter, but not both at once. Search wins.
    const path = search ? '/users/search' : role ? '/users/filter' : '/users';
    const { data } = await client.get<{ users: DummyUser[]; total: number }>(path, {
      params: {
        limit: pageSize,
        skip: (currentPage - 1) * pageSize,
        ...(search && { q: search }),
        ...(!search && role && { key: 'role', value: ROLE_TO_API[role] ?? role }),
        ...(sorter && {
          sortBy: SORT_FIELDS[sorter.field] ?? sorter.field,
          order: sorter.order,
        }),
      },
    });
    return { data: as<TData[]>(data.users.map(toUser)), total: data.total };
  },

  getOne: async <TData extends BaseRecord>(params: Parameters<DataProvider['getOne']>[0]) => {
    if (!isUsers(params.resource)) return demoDataProvider.getOne<TData>(params);
    const { data } = await client.get<DummyUser>(itemPath('users', params.id));
    return { data: as<TData>(toUser(data)) };
  },

  create: async (params) => {
    if (!isUsers(params.resource)) return demoDataProvider.create(params);
    const { data } = await client.post<DummyUser>(
      '/users/add',
      fromUser(params.variables as UserInput),
    );
    return { data: as(toUser(data)) };
  },

  update: async (params) => {
    if (!isUsers(params.resource)) return demoDataProvider.update(params);
    const { data } = await client.put<DummyUser>(
      itemPath('users', params.id),
      fromUser(params.variables as UserInput),
    );
    return { data: as(toUser(data)) };
  },

  deleteOne: async (params) => {
    if (!isUsers(params.resource)) return demoDataProvider.deleteOne(params);
    const { data } = await client.delete<DummyUser>(itemPath('users', params.id));
    return { data: as(toUser(data)) };
  },
};
