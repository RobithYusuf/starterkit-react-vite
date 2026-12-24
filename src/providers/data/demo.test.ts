import { beforeEach, describe, expect, it } from 'vitest';
import { readDemoDb, updateDemoDb } from '@/lib/demo-db';
import { setDemoSession } from '@/providers/auth/demo-session';
import type { Role, User } from '@/types';
import { demoDataProvider as provider } from './demo';

const list = (params: Partial<Parameters<typeof provider.getList>[0]> = {}) =>
  provider.getList<User>({ resource: 'users', ...params });
const update = (id: number, variables: object, resource = 'users') =>
  provider.update({ resource, id, variables });
const signInAs = (role: string) =>
  setDemoSession(readDemoDb().users.find((user) => user.role === role)!.id);

beforeEach(() => signInAs('super-admin'));

describe('lists', () => {
  it('paginates and reports the full total', async () => {
    const first = await list({ pagination: { currentPage: 1, pageSize: 10 } });
    const second = await list({ pagination: { currentPage: 2, pageSize: 10 } });
    expect(first.total).toBe(48);
    expect(second.data).toHaveLength(10);
    expect(second.data[0].id).not.toBe(first.data[0].id);
  });

  it('searches, filters and sorts', async () => {
    const { data, total } = await list({
      filters: [
        { field: 'search', operator: 'contains', value: ' PRATAMA ' },
        { field: 'role', operator: 'eq', value: 'user' },
      ],
      sorters: [{ field: 'name', order: 'desc' }],
    });
    expect(total).toBe(data.length);
    expect(data.length).toBeGreaterThan(1);
    expect(data.every((user) => user.name.includes('Pratama') && user.role === 'user')).toBe(true);
    expect(data.map((user) => user.name)).toEqual(data.map((user) => user.name).toSorted().toReversed());
  });
});

describe('users', () => {
  it('persists new users but never their password', async () => {
    const { data } = await provider.create<User>({
      resource: 'users',
      variables: { name: 'New', email: 'new@example.com', role: 'user', password: 'hunter2hunter2' },
    });
    expect((await provider.getOne<User>({ resource: 'users', id: data.id! })).data.name).toBe('New');
    expect(JSON.stringify(localStorage)).not.toContain('hunter2');
  });

  it('reports duplicate email addresses as a field error', async () => {
    await expect(update(5, { email: 'ADMIN@example.com' })).rejects.toMatchObject({
      statusCode: 422,
      errors: { email: expect.any(String) },
    });
  });

  it('protects the own account and the last super admin', async () => {
    await expect(provider.deleteOne({ resource: 'users', id: 1 })).rejects.toMatchObject({ statusCode: 409 });
    await expect(update(1, { role: 'user' })).rejects.toMatchObject({ statusCode: 409 });
    await expect(update(1, { status: 'inactive' })).rejects.toMatchObject({ statusCode: 409 });
    expect(readDemoDb().users[0]).toMatchObject({ role: 'super-admin', status: 'active' });
  });

  it('stops an admin from promoting anyone to super admin', async () => {
    signInAs('admin');
    await expect(update(2, { role: 'super-admin' })).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(1, { name: 'Hacked' })).rejects.toMatchObject({ statusCode: 403 });
    await expect(provider.deleteOne({ resource: 'users', id: 1 })).rejects.toMatchObject({ statusCode: 403 });
  });

  it('stops people from taking over accounts that can do more, including by a new role', async () => {
    signInAs('editor');
    await expect(update(2, { password: 'taken-over' })).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(3, { role: 'admin' })).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(3, { role: 'user' })).rejects.toMatchObject({ statusCode: 409 });
    await expect(update(4, { name: 'Renamed' })).resolves.toMatchObject({ data: { name: 'Renamed' } });
  });
});

describe('roles', () => {
  const roleId = (name: string) => readDemoDb().roles.find((role) => role.name === name)!.id;

  it('renames the role on its users too', async () => {
    const { data } = await provider.update<Role>({
      resource: 'roles',
      id: roleId('editor'),
      variables: { name: 'writer' },
    });
    expect(data.users_count).toBeGreaterThan(0);
    expect(readDemoDb().users.some((user) => user.role === 'editor')).toBe(false);
  });

  it('protects built-in roles and roles in use', async () => {
    await expect(update(roleId('super-admin'), { permissions: [] }, 'roles')).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(roleId('admin'), { name: 'boss' }, 'roles')).rejects.toMatchObject({ statusCode: 403 });
    await expect(provider.deleteOne({ resource: 'roles', id: roleId('user') })).rejects.toMatchObject({ statusCode: 403 });
    await expect(provider.deleteOne({ resource: 'roles', id: roleId('editor') })).rejects.toMatchObject({ statusCode: 409 });
  });

  it('only lets people grant permissions that they have', async () => {
    updateDemoDb((db) => {
      db.roles.find((role) => role.name === 'editor')!.permissions.push('roles.update');
    });
    signInAs('editor');
    const permissions = ['dashboard.view', 'users.delete'];
    await expect(update(roleId('editor'), { permissions }, 'roles')).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(roleId('admin'), { permissions: [] }, 'roles')).rejects.toMatchObject({ statusCode: 403 });
    await expect(update(roleId('user'), { permissions: ['users.view'] }, 'roles')).resolves.toBeDefined();
  });

  it('does not hand out the wildcard permission', async () => {
    await expect(
      provider.create({ resource: 'roles', variables: { name: 'root', permissions: ['*'] } }),
    ).rejects.toMatchObject({ statusCode: 422 });
  });
});

it('remembers that a mail password exists without storing it', async () => {
  const mail = { host: 'smtp.example.com', port: 587, username: 'u', encryption: 'tls', from_address: 'a@example.com' };
  const { data } = await provider.update({ resource: 'settings', id: 'mail', variables: { ...mail, password: 's3cret-smtp' } });
  expect(data).toEqual({ ...mail, has_password: true });
  expect(JSON.stringify(localStorage)).not.toContain('s3cret-smtp');
});

it('falls back to fresh demo data when the stored data is corrupted', () => {
  localStorage.setItem('starterkit:demo-db:v1', '{"users":"nope"}');
  expect(readDemoDb().users).toHaveLength(48);
});
