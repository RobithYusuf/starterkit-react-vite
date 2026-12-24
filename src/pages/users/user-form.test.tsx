import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readDemoDb, updateDemoDb } from '@/lib/demo-db';
import RoleEdit from '@/pages/roles/edit';
import RoleList from '@/pages/roles/list';
import { demoDataProvider } from '@/providers/data/demo';
import UserCreate from './create';
import UserEdit from './edit';
import { ADMIN, EDITOR, renderPage, SUPER_ADMIN } from '@/test/render-page';
import UserShow from './show';

vi.setConfig({ testTimeout: 60_000 });

const open = (url: string, signedInAs = SUPER_ADMIN) =>
  renderPage({
    pages: {
      '/users': <p>User list</p>,
      '/users/create': <UserCreate />,
      '/users/edit/:id': <UserEdit />,
      '/users/show/:id': <UserShow />,
      '/roles': <RoleList />,
      '/roles/edit/:id': <RoleEdit />,
    },
    url,
    signedInAs,
  });

const field = (name: RegExp) => screen.findByRole('textbox', { name });

describe('create user', () => {
  it('validates all fields at once', async () => {
    const create = vi.spyOn(demoDataProvider, 'create');
    const { user } = open('/users/create');
    await user.type(await field(/^Email/), 'not-an-email');
    await user.type(screen.getByLabelText(/^Password/), 'short');
    await user.type(screen.getByLabelText(/^Confirm password/), 'other');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByText('Enter a name.')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument();
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('sends role and password, and null for empty fields', async () => {
    const create = vi.spyOn(demoDataProvider, 'create');
    const { user } = open('/users/create');
    await user.type(await field(/^Name/), 'New Person');
    await user.type(await field(/^Email/), 'new@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'long-enough');
    await user.type(screen.getByLabelText(/^Confirm password/), 'long-enough');
    const role = screen.getByRole('combobox', { name: /^Role/ });
    await waitFor(() => expect(role).toBeEnabled());
    await user.click(role);
    await user.click(await screen.findByRole('option', { name: 'editor' }));
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    await screen.findByText('User list');
    expect(create.mock.calls[0][0].variables).toEqual({
      name: 'New Person',
      email: 'new@example.com',
      role: 'editor',
      status: 'active',
      phone: null,
      company: null,
      job_title: null,
      address: null,
      avatar_url: null,
      password: 'long-enough',
      password_confirmation: 'long-enough',
    });
  });

  it('shows a server error next to the field', async () => {
    const { user } = open('/users/create');
    await user.type(await field(/^Name/), 'Copycat');
    await user.type(await field(/^Email/), 'admin@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'long-enough');
    await user.type(screen.getByLabelText(/^Confirm password/), 'long-enough');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    await screen.findByText('This email address is already in use.');
    const email = await field(/^Email/);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('This email address is already in use.');
    expect(email).toHaveFocus();
  });

  it.each([
    [ADMIN, false],
    [SUPER_ADMIN, true],
  ])('user %i is offered the super admin role: %s', async (signedInAs, offered) => {
    const { user } = open('/users/create', signedInAs);
    const role = await screen.findByRole('combobox', { name: /^Role/ });
    await waitFor(() => expect(role).toBeEnabled());
    await user.click(role);
    await screen.findByRole('option', { name: 'editor' });
    expect(screen.queryAllByRole('option', { name: 'super-admin' })).toHaveLength(offered ? 1 : 0);
  });
});

describe('edit user', () => {
  it('clears an optional field and leaves the password alone', async () => {
    const update = vi.spyOn(demoDataProvider, 'update');
    const { user } = open('/users/edit/5');
    await user.clear(await field(/^Phone/));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('User list');
    expect(readDemoDb().users[4].phone).toBeNull();
    expect(update.mock.calls[0][0].variables).not.toHaveProperty('password');
  });

  it('shows the role read-only without permission to view roles', async () => {
    const update = vi.spyOn(demoDataProvider, 'update');
    const { user } = open('/users/edit/4', EDITOR);
    const role = await screen.findByRole('combobox', { name: /^Role/ });
    expect(role).toBeDisabled();
    expect(role).toHaveTextContent('user');
    await user.type(await field(/^Company/), ' Ltd');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('User list');
    expect(update.mock.calls[0][0].variables).not.toHaveProperty('role');
  });

  it('refuses to edit a super admin as an admin', async () => {
    open('/users/edit/1', ADMIN);
    await screen.findByText('You cannot edit this user');
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('refuses to edit somebody with more permissions', async () => {
    updateDemoDb((db) => {
      db.roles.find((role) => role.name === 'editor')!.permissions.push('roles.view');
    });
    open('/users/edit/2', EDITOR);
    expect(await screen.findByText('This user has more permissions than you have.')).toBeInTheDocument();
  });

  it('shows the refusal of the server when the roles are unknown', async () => {
    const { user, router } = open('/users/edit/2', EDITOR);
    await user.type(await field(/^Company/), ' Ltd');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('You cannot manage users with more permissions than you have.');
    expect(router.state.location.pathname).toBe('/users/edit/2');
  });

  it('does not open the form with an outdated copy when loading fails', async () => {
    const { user, router } = open('/users/show/4');
    await screen.findByRole('heading', { name: 'Regular User' });
    const getOne = vi.spyOn(demoDataProvider, 'getOne').mockRejectedValue({ statusCode: 500, message: 'Down' });
    await act(() => router.navigate('/users/edit/4'));
    const retry = await screen.findByRole('button', { name: /try again/i });
    expect(screen.queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument();
    getOne.mockRestore();
    await user.click(retry);
    expect(await field(/^Name/)).toHaveValue('Regular User');
  });

  it('cannot be saved while an image is uploading', async () => {
    let finish: (value: unknown) => void = () => {};
    vi.stubGlobal('createImageBitmap', () => new Promise((_, reject) => (finish = reject)));
    const { user } = open('/users/edit/4');
    const save = await screen.findByRole('button', { name: 'Save changes' });
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    await user.upload(screen.getByLabelText(/^Avatar/), new File([png], 'a.png', { type: 'image/png' }));
    await waitFor(() => expect(save).toBeDisabled());
    await act(async () => finish(new Error('damaged')));
    await waitFor(() => expect(save).toBeEnabled());
    vi.unstubAllGlobals();
  });

  it('does not pull people back who left while saving', async () => {
    let finish = () => {};
    const { user, router } = open('/users/edit/4');
    const save = demoDataProvider.update;
    vi.spyOn(demoDataProvider, 'update').mockImplementation(async (params) => {
      await new Promise<void>((resolve) => (finish = resolve));
      return save(params) as never;
    });
    await user.type(await field(/^Company/), ' Ltd');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('button', { name: 'Saving...' });
    act(() => void router.navigate('/roles'));
    await user.click(await screen.findByRole('button', { name: 'Discard changes' }));
    await screen.findByRole('heading', { name: 'Roles' });
    await act(async () => finish());
    await waitFor(() => expect(readDemoDb().users[3].company).toMatch(/ Ltd$/));
    expect(router.state.location.pathname).toBe('/roles');
  });

  it('does not let people change their own role or deactivate themselves', async () => {
    open('/users/edit/2', ADMIN);
    expect(await screen.findByText('You cannot change your own role.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^Role/ })).toBeDisabled();
    expect(await screen.findByRole('combobox', { name: /^Status/ })).toBeDisabled();
    expect(screen.getByText('You cannot deactivate your own account.')).toBeInTheDocument();
  });
});

describe('user details', () => {
  it('links email and phone', async () => {
    updateDemoDb((db) => {
      db.users[1].email = 'a?bcc=evil@example.com';
    });
    open('/users/show/2');
    expect(await screen.findByRole('link', { name: 'a?bcc=evil@example.com' })).toHaveAttribute(
      'href',
      'mailto:a%3Fbcc%3Devil@example.com',
    );
    expect(screen.getByRole('link', { name: '+62 812 5550 1001' })).toHaveAttribute(
      'href',
      'tel:+6281255501001',
    );
  });

  it('deletes the user and returns to the list', async () => {
    const { user } = open('/users/show/5');
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }),
    );
    await screen.findByText('User list');
    expect(readDemoDb().users.some((item) => item.id === 5)).toBe(false);
  });

  it('hides edit and delete for a super admin when viewed by an admin', async () => {
    open('/users/show/1', ADMIN);
    await screen.findByRole('heading', { name: 'Admin User' });
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('has a not-found state', async () => {
    open('/users/show/9999');
    await screen.findByText('User not found');
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/users');
  });
});

describe('related data', () => {
  it('updates the user count of a role after a user changes role', async () => {
    const { user, router } = open('/roles');
    const superAdmins = async () =>
      (await screen.findByRole('button', { name: 'Edit super-admin' })).closest('tr');
    expect(await superAdmins()).toHaveTextContent('Full access1Built-in');

    await act(() => router.navigate('/users/edit/2'));
    const role = await screen.findByRole('combobox', { name: /^Role/ });
    await waitFor(() => expect(role).toBeEnabled());
    await user.click(role);
    await user.click(await screen.findByRole('option', { name: 'super-admin' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('User list');

    await act(() => router.navigate('/roles'));
    await waitFor(async () =>
      expect(await superAdmins()).toHaveTextContent('Full access2Built-in'),
    );
  });

  it('updates the role name on a user after the role is renamed', async () => {
    const { user, router } = open('/users/show/3');
    await screen.findByText('editor');
    await act(() => router.navigate('/roles/edit/4'));
    const name = await field(/^Name/);
    await user.clear(name);
    await user.type(name, 'writer');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('table', { name: 'Roles' });
    await act(() => router.navigate('/users/show/3'));
    expect(await screen.findByText('writer')).toBeInTheDocument();
  });
});
