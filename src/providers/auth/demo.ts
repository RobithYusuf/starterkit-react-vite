import type { AuthProvider } from '@refinedev/core';
import { readDemoDb } from '@/lib/demo-db';
import { clearPrivateCache } from '@/lib/query-client';
import { clearDemoSession, getDemoSessionUser, setDemoSession } from './demo-session';

/** Shared by every demo account. It is public on purpose and protects nothing. */
export const DEMO_PASSWORD = 'password';

export const demoAuthProvider: AuthProvider = {
  login: async ({ email, password }: { email: string; password: string }) => {
    const user = readDemoDb().users.find(
      (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!user || user.status !== 'active' || password !== DEMO_PASSWORD) {
      return {
        success: false,
        error: { name: 'Sign in failed', message: 'Incorrect email or password.' },
      };
    }
    clearPrivateCache();
    setDemoSession(user.id);
    // No `redirectTo`: `LoginRoute` opens the requested page.
    return { success: true };
  },

  logout: async () => {
    clearDemoSession();
    clearPrivateCache();
    return { success: true, redirectTo: '/login' };
  },

  check: async () =>
    getDemoSessionUser()
      ? { authenticated: true }
      : { authenticated: false, logout: true, redirectTo: '/login' },

  getIdentity: async () => getDemoSessionUser(),

  getPermissions: async () => {
    const user = getDemoSessionUser();
    if (!user) return [];
    return readDemoDb().roles.find((role) => role.name === user.role)?.permissions ?? [];
  },

  updatePassword: async ({ current_password }: { current_password?: string }) => {
    if (current_password !== DEMO_PASSWORD) {
      return {
        success: false,
        error: {
          name: 'Password not changed',
          message: 'The current password is incorrect.',
          errors: { current_password: ['The current password is incorrect.'] },
        },
      };
    }
    return {
      success: true,
      successNotification: {
        message: 'Demo mode',
        description: `The form works, but demo accounts always keep the password "${DEMO_PASSWORD}".`,
      },
    };
  },

  onError: async (error: { statusCode?: number }) =>
    error.statusCode === 401 ? { logout: true, redirectTo: '/login' } : {},
};
