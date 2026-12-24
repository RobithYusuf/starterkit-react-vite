import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { api } from '@/lib/http';
import { queryClient } from '@/lib/query-client';
import { refreshRestSession, restAuthProvider as auth } from './rest';

const ME = { data: { user: { id: 1, name: 'Ana' }, permissions: ['users.view'] } };
const originalAdapter = api.defaults.adapter;

/** Maps `METHOD /path` to a status code or a response body. */
let routes: Record<string, unknown>;
let requests: string[];

beforeEach(() => {
  refreshRestSession();
  routes = {};
  requests = [];
  api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
    const key = `${config.method?.toUpperCase()} ${config.url}`;
    requests.push(key);
    const result = routes[key];
    if (result === undefined) throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    const status = typeof result === 'number' ? result : 200;
    const response = { data: status === 200 ? result : {}, status, statusText: '', headers: {}, config };
    if (status >= 400) throw new AxiosError('failed', 'ERR', config, null, response);
    return response;
  });
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

describe('restAuthProvider', () => {
  it('loads the session once for check, identity and permissions', async () => {
    routes['GET /auth/me'] = ME;
    const [check, identity, permissions] = await Promise.all([
      auth.check(),
      auth.getIdentity?.(),
      auth.getPermissions?.(),
    ]);
    expect(check.authenticated).toBe(true);
    expect(identity).toEqual(ME.data.user);
    expect(permissions).toEqual(['users.view']);
    expect(requests).toEqual(['GET /auth/me']);
  });

  it.each([401, 419])('treats %i as signed out', async (status) => {
    routes['GET /auth/me'] = status;
    expect((await auth.check()).authenticated).toBe(false);
  });

  it('does not sign anyone out because the server is unreachable or broken', async () => {
    await expect(auth.check()).rejects.toMatchObject({ statusCode: 0 });
    routes['GET /auth/me'] = 503;
    await expect(auth.check()).rejects.toMatchObject({ statusCode: 503 });
    expect(await auth.onError({ statusCode: 500 })).toEqual({});
  });

  it.each([['a web page', '<!doctype html>'], ['no `data` wrapper', ME.data]])(
    'does not take %s for a session',
    async (_, body) => {
      routes['GET /auth/me'] = body;
      await expect(auth.check()).rejects.toMatchObject({ statusCode: 502 });
    },
  );

  it('ends an expired session without a second request, so the address is kept', async () => {
    queryClient.setQueryData(['auth', 'check'], { authenticated: true });
    queryClient.setQueryData(['data', 'users'], ['private']);
    expect(await auth.onError({ statusCode: 401 })).toEqual({});
    expect(queryClient.getQueryData(['auth', 'check'])).toEqual({ authenticated: false });
    expect(queryClient.getQueryData(['data', 'users'])).toBeUndefined();
    expect(requests).toEqual([]);
  });

  it('drops the data of the previous user after a switch in another tab', async () => {
    routes['GET /auth/me'] = ME;
    await auth.check();
    queryClient.setQueryData(['data', 'users'], ['private']);
    refreshRestSession();
    await auth.check();
    expect(queryClient.getQueryData(['data', 'users'])).toEqual(['private']);

    routes['GET /auth/me'] = { data: { user: { id: 2, name: 'Budi' }, permissions: [] } };
    refreshRestSession();
    await auth.check();
    expect(queryClient.getQueryData(['data', 'users'])).toBeUndefined();
  });

  it('gets the CSRF cookie before signing in', async () => {
    routes['GET /sanctum/csrf-cookie'] = '';
    routes['POST /auth/login'] = {};
    expect((await auth.login({ email: 'a@example.com', password: 'x' })).success).toBe(true);
    expect(requests).toEqual(['GET /sanctum/csrf-cookie', 'POST /auth/login']);
  });

  it('reports a failed logout instead of pretending the session is gone', async () => {
    routes['POST /auth/logout'] = 500;
    expect((await auth.logout({})).success).toBe(false);
    routes['POST /auth/logout'] = 401;
    expect((await auth.logout({})).success).toBe(true);
  });

  it('sends only the password fields and passes on the field errors of the server', async () => {
    const bodies: unknown[] = [];
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      bodies.push(JSON.parse(config.data as string));
      const data = { message: 'Invalid.', errors: { current_password: ['Wrong password.'] } };
      const response = { data, status: 422, statusText: '', headers: {}, config };
      throw new AxiosError('failed', 'ERR', config, null, response);
    };
    const fields = { current_password: 'a', password: 'b', password_confirmation: 'b' };
    // Refine merges the query string of the page into the values.
    const result = await auth.updatePassword?.({ ...fields, role: 'super-admin' });
    expect(bodies).toEqual([fields]);
    expect(result).toMatchObject({
      success: false,
      error: { message: 'Invalid.', errors: { current_password: ['Wrong password.'] } },
    });
  });
});
