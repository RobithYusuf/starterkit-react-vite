import { Refine } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, test, vi } from 'vitest';
import { RESOURCES } from '@/config/resources';
import { readDemoDb } from '@/lib/demo-db';
import { accessControlProvider } from '@/providers/access-control-provider';
import { demoAuthProvider } from '@/providers/auth/demo';
import { setDemoSession } from '@/providers/auth/demo-session';
import { demoDataProvider } from '@/providers/data/demo';
import DashboardPage from '.';

function renderDashboard(email: string) {
  const account = readDemoDb().users.find((user) => user.email === email);
  if (!account) throw new Error(`No demo account ${email}`);
  setDemoSession(account.id);
  render(
    <MemoryRouter>
      <Refine
        authProvider={demoAuthProvider}
        dataProvider={demoDataProvider}
        accessControlProvider={accessControlProvider}
        routerProvider={routerProvider}
        resources={RESOURCES}
        options={{
          disableTelemetry: true,
          reactQuery: { clientConfig: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        }}
      >
        <DashboardPage />
      </Refine>
    </MemoryRouter>,
  );
}

test('a super admin sees totals, recent users and the role breakdown', async () => {
  renderDashboard('admin@example.com');
  expect(await screen.findByRole('heading', { name: 'Welcome back, Admin User' })).toBeVisible();
  expect(await screen.findByRole('link', { name: 'Total users 48' })).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Total roles 4' })).toBeInTheDocument();
  expect(await screen.findByText('1 user (2%)')).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Create role' })).toBeInTheDocument();
});

test('a plain user gets a useful page without any list request', async () => {
  const getList = vi.spyOn(demoDataProvider, 'getList');
  renderDashboard('user@example.com');
  expect(await screen.findByRole('heading', { name: 'Your account' })).toBeInTheDocument();
  expect(screen.getByText('user@example.com')).toBeInTheDocument();
  expect(screen.queryByText('Recent users')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Create/ })).not.toBeInTheDocument();
  expect(getList).not.toHaveBeenCalled();
});

test('a failed list explains itself and can be retried', async () => {
  vi.spyOn(demoDataProvider, 'getList').mockRejectedValueOnce({ statusCode: 500, message: 'Down' });
  renderDashboard('editor@example.com');
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('link', { name: 'Total users 48' })).toBeInTheDocument();
});
