import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, itemPath, toHttpError } from '@/lib/http';
import { buildListParams, restDataProvider } from './rest';
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';

const originalAdapter = api.defaults.adapter;
afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

/** Captures the final request instead of sending it. */
function respondWith(data: unknown, status = 200) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
    const response = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) throw new AxiosError('failed', 'ERR', config, null, response);
    return response;
  });
  api.defaults.adapter = adapter;
  return () => api.getUri(adapter.mock.calls[0][0]);
}

describe('buildListParams', () => {
  it('translates pagination, filters and sorting', () => {
    expect(
      buildListParams({
        currentPage: 3,
        pageSize: 25,
        filters: [
          { field: 'search', operator: 'contains', value: 'a&b' },
          { field: 'role', operator: 'eq', value: 'admin' },
          { field: 'status', operator: 'eq', value: '' },
          { field: 'created_at', operator: 'gte', value: '2026-01-01' },
        ],
        sorters: [
          { field: 'created_at', order: 'desc' },
          { field: 'name', order: 'asc' },
        ],
      }),
    ).toEqual({
      page: 3,
      per_page: 25,
      search: 'a&b',
      role: 'admin',
      'created_at[gte]': '2026-01-01',
      sort: '-created_at,name',
    });
  });
});

describe('restDataProvider', () => {
  it('encodes the search text and reads the Laravel pagination total', async () => {
    const requestedUrl = respondWith({ data: [{ id: 1 }], meta: { total: 40 } });
    const result = await restDataProvider.getList({
      resource: 'users',
      filters: [{ field: 'search', operator: 'contains', value: 'x&role=admin' }],
    });
    expect(result.total).toBe(40);
    expect(new URL(requestedUrl()).searchParams.get('search')).toBe('x&role=admin');
    expect(new URL(requestedUrl()).searchParams.has('role')).toBe(false);
  });

  it('exposes validation errors to forms', async () => {
    respondWith({ message: 'Invalid', errors: { email: ['Taken'] } }, 422);
    await expect(
      restDataProvider.create({ resource: 'users', variables: {} }),
    ).rejects.toEqual({ statusCode: 422, message: 'Invalid', errors: { email: ['Taken'] } });
  });

  it('survives a delete response without a body', async () => {
    respondWith('', 204);
    await expect(restDataProvider.deleteOne({ resource: 'users', id: 7 })).resolves.toEqual({ data: { id: 7 } });
  });

  it('never sends a request to another origin', async () => {
    const requestedUrl = respondWith({});
    await api.get('https://evil.example/steal');
    expect(new URL(requestedUrl()).origin).toBe('http://localhost:8000');
  });
});

describe('itemPath', () => {
  it('keeps ids inside their path segment', () => {
    expect(itemPath('users', 5)).toBe('/users/5');
    expect(itemPath('users', '../roles/1?x')).toBe('/users/..%2Froles%2F1%3Fx');
  });

  it.each(['', '.', '..'])('rejects %j', (id) => {
    expect(() => itemPath('users', id)).toThrow();
  });
});

it('describes network failures in plain language', () => {
  expect(toHttpError(new AxiosError('Network Error', 'ERR_NETWORK', { headers: new AxiosHeaders() }))).toMatchObject({
    statusCode: 0,
    message: expect.stringContaining('Could not reach the server'),
  });
});
