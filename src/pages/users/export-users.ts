import type { CrudFilters, CrudSorting, DataProvider } from '@refinedev/core';
import type { CsvColumn } from '@/lib/csv';
import type { User } from '@/types';

/** Keeps the browser responsive. Bigger exports belong on the server. */
export const EXPORT_LIMIT = 5000;
const PAGE_SIZE = 100;

export const USER_CSV_COLUMNS: CsvColumn<User>[] = [
  { header: 'ID', value: (user) => user.id },
  { header: 'Name', value: (user) => user.name },
  { header: 'Email', value: (user) => user.email },
  { header: 'Phone', value: (user) => user.phone },
  { header: 'Role', value: (user) => user.role },
  { header: 'Status', value: (user) => user.status },
  { header: 'Company', value: (user) => user.company },
  { header: 'Job title', value: (user) => user.job_title },
  { header: 'Address', value: (user) => user.address },
  { header: 'Created at', value: (user) => user.created_at },
];

/** Loads every page of the current filter result, up to `limit` rows. */
export async function fetchUsersForExport(
  provider: DataProvider,
  query: { filters: CrudFilters; sorters: CrudSorting },
  limit = EXPORT_LIMIT,
): Promise<{ users: User[]; total: number }> {
  const users: User[] = [];
  for (let currentPage = 1; ; currentPage += 1) {
    const { data, total } = await provider.getList<User>({
      resource: 'users',
      pagination: { currentPage, pageSize: PAGE_SIZE, mode: 'server' },
      ...query,
    });
    users.push(...data);
    // The empty page check ends the loop when rows are deleted meanwhile.
    if (data.length === 0 || users.length >= Math.min(total, limit)) {
      return { users: users.slice(0, limit), total };
    }
  }
}
