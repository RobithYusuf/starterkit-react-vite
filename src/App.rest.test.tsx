import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });

const LONG = { timeout: 15_000 };
const ME = { data: { user: { id: 1, name: 'Ana', role: 'admin' }, permissions: ['*'] } };

it('keeps the address through sign-in, and never leaves a blank page', async () => {
  vi.stubEnv('VITE_DATA_PROVIDER', 'rest');
  // The app creates its router on import, so the address has to be set first. The
  // `%` used to crash Refine, and `to` is the parameter that it follows unchecked.
  const target = '/users?q=100%25';
  window.history.replaceState(null, '', `/login?to=//evil.example&next=${encodeURIComponent(target)}`);
  const { api } = await import('@/lib/http');
  const { refreshRestSession } = await import('@/providers/auth/rest');

  let me: unknown = 401;
  const requests: string[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const key = `${config.method?.toUpperCase()} ${config.url}`;
    requests.push(key);
    const results: Record<string, unknown> = {
      'GET /auth/me': me,
      'GET /settings/public': 404,
      'GET /users/7': { data: { id: 7, name: 'Budi', email: 'budi@example.com', role: 'user', status: 'active' } },
    };
    const result = results[key] ?? { data: [], total: 0 };
    const status = typeof result === 'number' ? result : 200;
    const data = status === 200 ? result : { message: `Status ${status}` };
    const response = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) throw new AxiosError('failed', 'ERR', config, null, response);
    if (key === 'POST /auth/login') me = ME;
    return response;
  };

  // Pages whose access was not checked yet, unlike those in the sidebar.
  const openPage = (path: string) =>
    act(() => {
      refreshRestSession();
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

  const { default: App } = await import('./App');
  const user = userEvent.setup();
  render(<App />);

  await user.type(await screen.findByLabelText(/^Email/, undefined, LONG), 'ana@example.com');
  expect(window.location.search).toBe(`?next=${encodeURIComponent(target)}`);
  await user.type(screen.getByLabelText(/^Password/), 'secret');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('searchbox', undefined, LONG)).toHaveValue('100%');
  expect(window.location.pathname).toBe('/users');

  // The server fails while the permission for a page is loading.
  me = 503;
  openPage('/users/show/7');
  expect(await screen.findByText('Status 503', undefined, LONG)).toBeInTheDocument();
  me = ME;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: 'Budi' }, LONG)).toBeInTheDocument();

  // The session is over: sign in again, and return to the same page.
  me = 401;
  openPage('/roles/edit/4');
  await screen.findByRole('button', { name: 'Sign in' }, LONG);
  await waitFor(() => expect(window.location.search).toBe('?next=%2Froles%2Fedit%2F4'));
  expect(requests).not.toContain('POST /auth/logout');
});
