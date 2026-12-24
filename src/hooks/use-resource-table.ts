import {
  useTable,
  type BaseRecord,
  type CrudFilter,
  type CrudFilters,
  type CrudSort,
  type CrudSorting,
  type HttpError,
} from '@refinedev/core';
import { keepPreviousData } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDebounce } from './use-debounce';

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];

export interface ResourceTableOptions {
  resource: string;
  /** Fields that `setFilter` may change. Each one becomes a URL parameter. */
  filterFields?: readonly string[];
  /** Used while the user has not picked a sort order. */
  defaultSort?: CrudSort;
}

export interface ResourceTable<T> {
  rows: T[];
  total: number;
  isLoading: boolean;
  /** Old rows are still shown while new ones load. */
  isRefetching: boolean;
  error: HttpError | null;
  retry: () => void;

  page: number;
  pageCount: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;

  sort: CrudSort | undefined;
  toggleSort: (field: string) => void;

  /** Text in the search box. The request follows after a short pause. */
  search: string;
  setSearch: (search: string) => void;
  getFilter: (field: string) => string | undefined;
  setFilter: (field: string, value: string | undefined) => void;
  hasFilters: boolean;
  clearFilters: () => void;

  /** What the current rows were requested with, for example to export them. */
  query: { filters: CrudFilters; sorters: CrudSorting };
}

interface UrlState {
  page: number;
  pageSize: number;
  sorters: CrudSort[];
  filters: CrudFilter[];
}

/** Anything in the address bar can be edited by hand, so fall back to defaults. */
function readUrl(
  params: URLSearchParams,
  filterFields: readonly string[],
  defaultSort: CrudSort | undefined,
): UrlState {
  const page = Number(params.get('page'));
  const pageSize = Number(params.get('per_page'));
  const sort = params.get('sort');
  const search = params.get('q');

  const filters: CrudFilter[] = filterFields.flatMap((field) => {
    const value = params.get(field);
    return value ? [{ field, operator: 'eq' as const, value }] : [];
  });
  if (search) filters.unshift({ field: 'search', operator: 'contains', value: search });

  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZE_OPTIONS.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    sorters: sort
      ? [{ field: sort.replace(/^-/, ''), order: sort.startsWith('-') ? 'desc' : 'asc' }]
      : defaultSort
        ? [defaultSort]
        : [],
    filters,
  };
}

/**
 * Server-side table state that lives in the URL, for example
 * `/users?q=ana&role=admin&sort=-name&page=2`.
 *
 * The URL is the only source of truth and Refine's table follows it. Refine's
 * own `syncWithLocation` is off because it writes values without encoding them,
 * so a search for `R&D` or `+62` would come back broken after a reload.
 */
export function useResourceTable<T extends BaseRecord>({
  resource,
  filterFields = [],
  defaultSort,
}: ResourceTableOptions): ResourceTable<T> {
  const [params, setParams] = useSearchParams();
  const urlState = readUrl(params, filterFields, defaultSort);

  const { tableQuery, result, currentPage, pageSize, sorters, filters, ...table } = useTable<
    T,
    HttpError
  >({
    resource,
    syncWithLocation: false,
    pagination: { currentPage: urlState.page, pageSize: urlState.pageSize },
    sorters: { initial: urlState.sorters },
    filters: { initial: urlState.filters },
    queryOptions: { placeholderData: keepPreviousData },
    // The table shows the error itself, with a retry button.
    errorNotification: false,
  });

  // Compared as text, so options written inline do not count as a change.
  const urlKey = JSON.stringify(urlState);
  const { setCurrentPage, setPageSize, setSorters, setFilters } = table;
  useEffect(() => {
    const next = JSON.parse(urlKey) as UrlState;
    setCurrentPage(next.page);
    setPageSize(next.pageSize);
    setSorters(next.sorters);
    setFilters(next.filters, 'replace');
  }, [urlKey, setCurrentPage, setPageSize, setSorters, setFilters]);

  const updateUrl = useCallback(
    (changes: Record<string, string | undefined>, options?: { replace: boolean }) =>
      setParams((current) => {
        for (const [key, value] of Object.entries(changes)) {
          if (value) current.set(key, value);
          else current.delete(key);
        }
        return current;
      }, options),
    [setParams],
  );

  /* ------------------------------------------------------------- search */

  const urlSearch = params.get('q') ?? '';
  const [search, setSearch] = useState(urlSearch);
  const [seenUrlSearch, setSeenUrlSearch] = useState(urlSearch);
  const settledSearch = useDebounce(search);

  if (urlSearch !== seenUrlSearch) {
    setSeenUrlSearch(urlSearch);
    // Changed by the back button or a link rather than by typing.
    if (urlSearch !== settledSearch.trim()) setSearch(urlSearch);
  }

  useEffect(() => {
    if (settledSearch === search && search.trim() !== urlSearch) {
      // Replace, so the back button does not step through every typed word.
      updateUrl({ q: search.trim(), page: undefined }, { replace: true });
    }
  }, [search, settledSearch, urlSearch, updateUrl]);

  /* ---------------------------------------------------------- step back */

  const total = result.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const isPageGone =
    tableQuery.isSuccess &&
    !tableQuery.isFetching &&
    !tableQuery.isPlaceholderData &&
    currentPage > pageCount;

  useEffect(() => {
    // For example after deleting the last row of the last page.
    if (isPageGone) {
      updateUrl({ page: pageCount > 1 ? String(pageCount) : undefined }, { replace: true });
    }
  }, [isPageGone, pageCount, updateUrl]);

  const isLoading = tableQuery.isPending || isPageGone;
  const sort = sorters.at(0);

  return {
    rows: result.data,
    total,
    isLoading,
    isRefetching: tableQuery.isFetching && !isLoading,
    error: tableQuery.error,
    retry: () => void tableQuery.refetch(),

    page: currentPage,
    pageCount,
    setPage: (page) => updateUrl({ page: page > 1 ? String(page) : undefined }),
    pageSize,
    setPageSize: (size) => updateUrl({ per_page: String(size), page: undefined }),

    sort,
    toggleSort: (field) => {
      const next = sort?.field !== field ? field : sort.order === 'asc' ? `-${field}` : undefined;
      // Going back to the default would do nothing when it is this very column.
      const fallback = defaultSort?.field === field ? field : undefined;
      updateUrl({ sort: next ?? fallback, page: undefined });
    },

    search,
    setSearch,
    getFilter: (field) => params.get(field) || undefined,
    setFilter: (field, value) => updateUrl({ [field]: value, page: undefined }),
    hasFilters: urlState.filters.length > 0,
    clearFilters: () => {
      setSearch('');
      updateUrl({
        q: undefined,
        page: undefined,
        ...Object.fromEntries(filterFields.map((field) => [field, undefined])),
      });
    },

    query: { filters, sorters },
  };
}
