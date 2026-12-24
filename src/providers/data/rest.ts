import type {
  BaseRecord,
  CrudFilters,
  CrudSorting,
  DataProvider,
  Pagination,
} from '@refinedev/core';
import { env } from '@/config/env';
import { api, itemPath } from '@/lib/http';

/**
 * JSON REST adapter that follows Laravel conventions:
 *
 *   GET    /users?page=1&per_page=10&search=ana&role=admin&sort=-created_at
 *   GET    /users/1
 *   POST   /users
 *   PUT    /users/1
 *   DELETE /users/1
 *
 * Responses are wrapped in `{ data }`. Lists add `{ meta: { total } }` or `{ total }`.
 */
interface ListResponse<T> {
  data: T[];
  total?: number;
  meta?: { total?: number };
}

const SIMPLE_OPERATORS = new Set(['eq', 'contains']);

export function buildListParams({
  currentPage = 1,
  pageSize = 10,
  mode = 'server',
  filters = [],
  sorters = [],
}: Pagination & {
  filters?: CrudFilters;
  sorters?: CrudSorting;
}): Record<string, string | number> {
  const params: Record<string, string | number> =
    mode === 'off' ? {} : { page: currentPage, per_page: pageSize };
  for (const filter of filters) {
    if (!('field' in filter)) {
      throw new Error('The REST provider does not support nested and/or filters.');
    }
    const { field, operator, value } = filter;
    if (value === undefined || value === null || value === '') continue;
    const key = SIMPLE_OPERATORS.has(operator) ? field : `${field}[${operator}]`;
    params[key] = Array.isArray(value) ? value.join(',') : String(value);
  }
  if (sorters.length > 0) {
    params.sort = sorters.map(({ field, order }) => (order === 'desc' ? `-${field}` : field)).join();
  }
  return params;
}

export const restDataProvider: DataProvider = {
  getApiUrl: () => env.apiUrl,

  getList: async <TData extends BaseRecord>({
    resource,
    pagination,
    filters,
    sorters,
  }: Parameters<DataProvider['getList']>[0]) => {
    const { data } = await api.get<ListResponse<TData>>(`/${resource}`, {
      params: buildListParams({ ...pagination, filters, sorters }),
    });
    return { data: data.data, total: data.meta?.total ?? data.total ?? data.data.length };
  },

  getOne: async ({ resource, id }) => (await api.get(itemPath(resource, id))).data,

  create: async ({ resource, variables }) => (await api.post(`/${resource}`, variables)).data,

  update: async ({ resource, id, variables }) =>
    (await api.put(itemPath(resource, id), variables)).data,

  deleteOne: async ({ resource, id }) => {
    // `204 No Content` has no body.
    const { data } = await api.delete(itemPath(resource, id));
    return { data: data?.data ?? { id } };
  },
};
