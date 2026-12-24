import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readDemoDb, updateDemoDb } from '@/lib/demo-db';
import { renderPage } from '@/test/render-page';
import RoleCreate from './create';
import RoleEdit from './edit';
import RoleList from './list';
import { createRoleSchema, normalizeRoleName } from './role-schema';

vi.setConfig({ testTimeout: 60_000 });

const open = (url: string) =>
  renderPage({
    pages: {
      '/roles': <RoleList />,
      '/roles/create': <RoleCreate />,
      '/roles/edit/:id': <RoleEdit />,
    },
    url,
  });

const findRole = (name: string) => readDemoDb().roles.find((role) => role.name === name);

describe('normalizeRoleName', () => {
  it.each([
    ['Content Editor', 'content-editor'],
    ['  --Éditeur_en  chef!! ', 'editeur-en-chef'],
    ['Level 2', 'level-2'],
    ['!!!', ''],
  ])('turns "%s" into "%s"', (text, expected) => {
    expect(normalizeRoleName(text)).toBe(expected);
  });

  it('does not rename an untouched role', () => {
    const values = { name: 'Legacy_Name', description: '', permissions: [] };
    expect(createRoleSchema('Legacy_Name').parse(values).name).toBe('Legacy_Name');
    expect(createRoleSchema().parse(values).name).toBe('legacy-name');
  });
});

describe('roles list', () => {
  it('protects built-in roles', async () => {
    open('/roles');
    expect(await screen.findByText('Full access')).toBeInTheDocument();
    for (const name of ['super-admin', 'admin', 'user']) {
      expect(screen.getByRole('button', { name: `Delete ${name}` })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    }
    expect(screen.getByRole('button', { name: 'Edit super-admin' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Edit admin' })).toBeInTheDocument();
  });

  it('shows why an assigned role cannot be deleted', async () => {
    const { user } = open('/roles');
    await user.click(await screen.findByRole('button', { name: 'Delete editor' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }),
    );
    expect(await screen.findByText(/This role is still assigned to/)).toBeInTheDocument();
    expect(findRole('editor')).toBeDefined();
  });
});

describe('role form', () => {
  it('previews and saves the normalised name', async () => {
    const { user } = open('/roles/create');
    await user.type(await screen.findByRole('textbox', { name: /^Name/ }), 'Content Editor');
    expect(screen.getByText('content-editor')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Users: update' }));
    await user.click(screen.getByRole('button', { name: 'Create role' }));
    await screen.findByRole('table', { name: 'Roles' });
    expect(findRole('content-editor')).toMatchObject({
      description: null,
      permissions: ['users.view', 'users.update'],
    });
  });

  it('shows a duplicate name next to the field', async () => {
    const { user } = open('/roles/create');
    await user.type(await screen.findByRole('textbox', { name: /^Name/ }), 'Editor');
    await user.click(screen.getByRole('button', { name: 'Create role' }));
    await screen.findByText('This role name is already in use.');
    expect(screen.getByRole('textbox', { name: /^Name/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('refuses to edit the super admin role by URL', async () => {
    open('/roles/edit/1');
    await screen.findByText('This role cannot be edited');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps the name of a built-in role and unknown permissions', async () => {
    updateDemoDb((db) => {
      db.roles[1].permissions.push('reports.view');
    });
    const { user } = open('/roles/edit/2');
    expect(await screen.findByRole('textbox', { name: /^Name/ })).toHaveAttribute('readonly');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), '!');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('table', { name: 'Roles' });
    expect(findRole('admin')?.permissions).toContain('reports.view');
    expect(findRole('admin')?.description).toMatch(/!$/);
  });
});
