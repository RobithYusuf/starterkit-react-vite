import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { readDemoDb, updateDemoDb } from '@/lib/demo-db';
import { demoDataProvider } from '@/providers/data/demo';
import { fetchUsersForExport } from './export-users';
import UserList from './list';
import { ADMIN, EDITOR, renderPage } from '@/test/render-page';

vi.setConfig({ testTimeout: 60_000 });

const open = (url: string, signedInAs?: number) =>
  renderPage({ pages: { '/users': <UserList /> }, url, signedInAs });

const bodyRows = () => screen.getAllByRole('row').slice(1);
const firstRow = () => bodyRows()[0];
const param = (router: ReturnType<typeof open>['router'], name: string) =>
  new URLSearchParams(router.state.location.search).get(name);

describe('users list', () => {
  it('searches once after typing and goes back to page 1', async () => {
    const getList = vi.spyOn(demoDataProvider, 'getList');
    const { router } = open('/users?page=3');
    await screen.findByText(/21 to 30 of 48/);

    // Slow enough for a request per key if the search were not debounced.
    await userEvent.setup({ delay: 60 }).type(screen.getByRole('searchbox', { name: 'Search users' }), 'ayu');
    await screen.findByText(/1 to 5 of 5/);

    expect(param(router, 'q')).toBe('ayu');
    expect(param(router, 'page')).toBeNull();
    const searches = getList.mock.calls.flatMap(([{ filters = [] }]) =>
      filters.filter((filter) => 'field' in filter && filter.field === 'search'),
    );
    expect(searches).toEqual([{ field: 'search', operator: 'contains', value: 'ayu' }]);
  });

  it.each(['R&D #1 100%', '+62 812 5550 1005'])('keeps "%s" intact in the URL', async (text) => {
    updateDemoDb((db) => {
      db.users[5].company = 'R&D #1 100%';
      db.users[5].phone = '+62 812 5550 1005';
    });
    const { user, router } = open('/users');
    await user.type(await screen.findByRole('searchbox'), text);
    await screen.findByText(/1 to 1 of 1/);
    expect(param(router, 'q')).toBe(text);
  });

  it('restores the state from the URL', async () => {
    open(`/users?q=${encodeURIComponent('example.com')}&role=user&sort=-name&page=2&per_page=25`);
    const count = readDemoDb().users.filter((item) => item.role === 'user').length;
    await screen.findByText(`Showing 26 to ${count} of ${count} results`);
    expect(screen.getByRole('searchbox')).toHaveValue('example.com');
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveTextContent('user');
    expect(screen.getByRole('columnheader', { name: 'User' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('ignores nonsense in the URL', async () => {
    open('/users?page=-4&per_page=100000');
    await screen.findByText(/1 to 10 of 48/);
  });

  it('sorts ascending, descending and back to the default', async () => {
    const { user, router } = open('/users');
    await screen.findByText(/1 to 10 of 48/);
    const header = screen.getByRole('columnheader', { name: 'User' });
    const button = within(header).getByRole('button');

    await user.click(button);
    await waitFor(() => expect(firstRow()).toHaveTextContent('Admin User'));
    expect(header).toHaveAttribute('aria-sort', 'ascending');

    await user.click(button);
    await waitFor(() => expect(firstRow()).toHaveTextContent('Regular User'));
    expect(header).toHaveAttribute('aria-sort', 'descending');

    await user.click(button);
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'none'));
    expect(param(router, 'sort')).toBeNull();
  });

  it('filters, explains an empty result and clears everything', async () => {
    const { user, router } = open('/users?q=nobody-has-this-name');
    await screen.findByText('No results');
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }));
    await screen.findByText(/1 to 10 of 48/);
    expect(screen.getByRole('searchbox')).toHaveValue('');

    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(await screen.findByRole('option', { name: 'super-admin' }));
    await screen.findByText(/1 to 1 of 1/);
    expect(param(router, 'role')).toBe('super-admin');
  });

  it('follows the back button', async () => {
    const { user, router } = open('/users');
    await screen.findByText(/1 to 10 of 48/);
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await screen.findByText(/11 to 20 of 48/);
    await act(() => router.navigate(-1));
    await screen.findByText(/1 to 10 of 48/);
  });

  it('steps back when the last row of the last page is deleted', async () => {
    updateDemoDb((db) => {
      db.users = db.users.slice(0, 11);
    });
    const { user, router } = open('/users?page=2');
    await screen.findByText(/11 to 11 of 11/);
    await user.click(screen.getByRole('button', { name: /^Delete / }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }),
    );
    await screen.findByText(/1 to 10 of 10/);
    expect(param(router, 'page')).toBeNull();
  });

  it('deletes the selected rows but never the signed-in user', async () => {
    const { user } = open('/users');
    await screen.findByText(/1 to 10 of 48/);
    expect(screen.getByRole('checkbox', { name: /Cannot select Admin User/ })).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
    expect(screen.getByText('9 selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete selected' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }),
    );
    await screen.findByText(/1 to 10 of 39/);
    expect(await screen.findByText('9 users were deleted')).toBeInTheDocument();
    expect(readDemoDb().users[0].name).toBe('Admin User');
  });

  it('reports a partly failed bulk delete', async () => {
    const { deleteOne } = demoDataProvider;
    vi.spyOn(demoDataProvider, 'deleteOne').mockImplementation(((params: { id: number }) =>
      params.id === 2
        ? Promise.reject({ statusCode: 409, message: 'This user is busy.' })
        : deleteOne(params as never)) as typeof deleteOne);
    const { user } = open('/users');
    await user.click(await screen.findByRole('checkbox', { name: 'Select Manager User' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Editor User' }));
    await user.click(screen.getByRole('button', { name: 'Delete selected' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }),
    );
    await screen.findByText('Could not delete 1 of 2 users');
    expect(screen.getByText('This user is busy.')).toBeInTheDocument();
    await screen.findByText(/1 to 10 of 47/);
  });

  it('protects super admins and oneself from an admin', async () => {
    const { user } = open('/users', ADMIN);
    const row = (await screen.findByText('admin@example.com')).closest('tr');
    if (!row) throw new Error('Row not found');
    expect(within(row).getByRole('button', { name: 'Edit Admin User' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const deleteButton = within(row).getByRole('button', { name: 'Delete Admin User' });
    await user.click(deleteButton);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      (await screen.findAllByText('Only a super admin can manage super admin accounts.')).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Delete Manager User' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('offers only what the role allows', async () => {
    const { user } = open('/users', EDITOR);
    await screen.findByRole('link', { name: 'Edit Manager User' });
    expect(screen.queryByRole('link', { name: 'Add user' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    // No `roles.view`, so the options come from the visible rows.
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    expect(await screen.findByRole('option', { name: 'editor' })).toBeInTheDocument();
  });

  it('shows an error with a retry', async () => {
    const getList = vi
      .spyOn(demoDataProvider, 'getList')
      .mockRejectedValue({ statusCode: 500, message: 'Database is down' });
    const { user } = open('/users');
    await screen.findByText('Database is down');
    getList.mockRestore();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText(/1 to 10 of 48/);
  });
});

describe('fetchUsersForExport', () => {
  const query = {
    filters: [{ field: 'status', operator: 'eq' as const, value: 'active' }],
    sorters: [],
  };

  it('loads every page of the filter result', async () => {
    updateDemoDb((db) => {
      const [template] = db.users;
      db.users = Array.from({ length: 250 }, (_, i) => ({ ...template, id: i + 1 }));
      db.users[0].status = 'inactive';
    });
    const { users, total } = await fetchUsersForExport(demoDataProvider, query);
    expect(total).toBe(249);
    expect(new Set(users.map((item) => item.id)).size).toBe(249);
  });

  it('stops at the limit', async () => {
    const { users, total } = await fetchUsersForExport(demoDataProvider, query, 20);
    expect(users).toHaveLength(20);
    expect(total).toBeGreaterThan(20);
  });
});
