import { describe, expect, it } from 'vitest';
import { updateDemoDb } from '@/lib/demo-db';
import { accessControlProvider } from '@/providers/access-control-provider';
import { DEMO_PASSWORD, demoAuthProvider as auth } from './demo';

const login = (email: string, password = DEMO_PASSWORD) => auth.login({ email, password });

describe('demoAuthProvider', () => {
  it('no longer accepts any email and password', async () => {
    expect((await login('stranger@example.com')).success).toBe(false);
    expect((await login('admin@example.com', 'wrong')).success).toBe(false);
    expect((await auth.check()).authenticated).toBe(false);
  });

  it('gives each account the permissions of its role', async () => {
    await login('user@example.com');
    expect(await auth.getPermissions?.()).toEqual(['dashboard.view']);
    expect(await accessControlProvider.can({ resource: 'users', action: 'list' })).toMatchObject({ can: false });
    await login('Admin@Example.com ');
    expect(await accessControlProvider.can({ resource: 'users', action: 'delete' })).toEqual({ can: true });
  });

  it('ignores a tampered session', async () => {
    sessionStorage.setItem('starterkit:demo-session', '{not json');
    expect((await auth.check()).authenticated).toBe(false);
    sessionStorage.setItem('starterkit:demo-session', '{"userId":9999,"role":"super-admin"}');
    expect((await auth.check()).authenticated).toBe(false);
    expect(await auth.getPermissions?.()).toEqual([]);
  });

  it('signs a deactivated user out', async () => {
    await login('user@example.com');
    updateDemoDb((db) => {
      db.users.find((user) => user.email === 'user@example.com')!.status = 'inactive';
    });
    expect((await auth.check()).authenticated).toBe(false);
  });

  it('forgets the session on logout', async () => {
    await login('admin@example.com');
    await auth.logout({});
    expect(await auth.getIdentity?.()).toBeNull();
  });
});
