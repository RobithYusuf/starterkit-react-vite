import { Refine } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, test, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { RESOURCES } from '@/config/resources';
import { readDemoDb } from '@/lib/demo-db';
import { accessControlProvider } from '@/providers/access-control-provider';
import { demoAuthProvider } from '@/providers/auth/demo';
import { setDemoSession } from '@/providers/auth/demo-session';
import { demoDataProvider } from '@/providers/data/demo';
import { Layout } from '.';

function BrokenPage(): never {
  throw new Error('boom');
}

function renderLayout(email: string, path = '/') {
  const account = readDemoDb().users.find((user) => user.email === email);
  if (!account) throw new Error(`No demo account ${email}`);
  setDemoSession(account.id);
  render(
    <MemoryRouter initialEntries={[path]}>
      <TooltipProvider>
        <Refine
          authProvider={demoAuthProvider}
          dataProvider={demoDataProvider}
          accessControlProvider={accessControlProvider}
          routerProvider={routerProvider}
          resources={RESOURCES}
          options={{ disableTelemetry: true, reactQuery: { clientConfig: new QueryClient() } }}
        >
          <Routes>
            <Route element={<Layout />}>
              <Route path="/roles" element={<BrokenPage />} />
              <Route path="/users/show/:id" element="User details" />
              <Route path="*" element="Some page" />
            </Route>
          </Routes>
        </Refine>
      </TooltipProvider>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const sidebar = () => screen.getByRole('navigation', { name: 'Main' });
const findLink = (name: string) => within(sidebar()).findByRole('link', { name });
const linkNames = () =>
  within(sidebar())
    .getAllByRole('link')
    .map((link) => link.textContent);

test('the sidebar only lists pages the user may open', async () => {
  renderLayout('editor@example.com');
  await findLink('Users');
  expect(linkNames()).toEqual(['Dashboard', 'Users']);
});

test('a super admin sees every page', async () => {
  renderLayout('admin@example.com');
  await findLink('Settings');
  expect(linkNames()).toEqual(['Dashboard', 'Users', 'Roles', 'Settings']);
});

test.each([
  ['/', 'Dashboard'],
  ['/users', 'Users'],
  ['/users/show/3', 'Users'],
  ['/users-archive', null],
])('on %s the current page is %s', async (path, current) => {
  renderLayout('admin@example.com', path);
  await findLink('Settings');
  const active = within(sidebar())
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent);
  expect(active).toEqual(current ? [current] : []);
});

test('remembers the collapsed sidebar and keeps the link names', async () => {
  const user = renderLayout('admin@example.com');
  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  expect(await findLink('Users')).toBeInTheDocument();
  expect(localStorage.getItem('starterkit:sidebar-collapsed')).toBe('true');
});

test('the mobile drawer is a dialog that closes with Escape and after navigating', async () => {
  const user = renderLayout('admin@example.com');
  await findLink('Users');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Open navigation' }));
  expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  await user.click(screen.getByRole('button', { name: 'Open navigation' }));
  const drawer = screen.getByRole('dialog', { name: 'Navigation' });
  await user.click(await within(drawer).findByRole('link', { name: 'Users' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await findLink('Users')).toHaveAttribute('aria-current', 'page');
});

test('a broken page keeps the shell, and navigating away recovers', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const user = renderLayout('admin@example.com', '/roles');
  expect(within(screen.getByRole('main')).getByRole('alert')).toHaveTextContent(
    'Something went wrong',
  );
  await user.click(await findLink('Users'));
  expect(await screen.findByText('Some page')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('the skip link moves the focus to the page', async () => {
  const user = renderLayout('admin@example.com');
  await user.click(screen.getByRole('link', { name: 'Skip to content' }));
  expect(screen.getByRole('main')).toHaveFocus();
});

test.each(['{Control>}k{/Control}', '{Meta>}k{/Meta}'])(
  '%s toggles the command palette',
  async (shortcut) => {
    const user = renderLayout('admin@example.com');
    await user.keyboard(shortcut);
    expect(await screen.findByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveFocus();
    expect(await screen.findByRole('option', { name: 'Create role' })).toBeInTheDocument();

    await user.keyboard(shortcut);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
);

test('the palette finds users on the server and opens them with Enter', async () => {
  const getList = vi.spyOn(demoDataProvider, 'getList');
  const user = renderLayout('editor@example.com');
  await user.keyboard('{Control>}k{/Control}');
  await screen.findByRole('option', { name: 'Users' });

  await user.type(screen.getByRole('combobox'), 'c');
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(getList).not.toHaveBeenCalled();

  await user.type(screen.getByRole('combobox'), 'itra w');
  expect(await screen.findByRole('option', { name: /Citra Wijaya/ })).toBeInTheDocument();
  expect(getList).toHaveBeenCalledTimes(1);
  await user.keyboard('{Enter}');
  expect(await screen.findByText('User details')).toBeInTheDocument();
});

test('the palette offers only what the role permits', async () => {
  const getList = vi.spyOn(demoDataProvider, 'getList');
  const user = renderLayout('user@example.com');
  await user.keyboard('{Control>}k{/Control}');
  await screen.findByRole('option', { name: 'Dashboard' });
  expect(screen.queryByRole('option', { name: 'Users' })).not.toBeInTheDocument();
  expect(screen.queryByRole('option', { name: /Create/ })).not.toBeInTheDocument();

  await user.type(screen.getByRole('combobox'), 'citra');
  expect(await screen.findByText('No results found.')).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(getList).not.toHaveBeenCalled();
});
