import type { AuthProvider } from '@refinedev/core';

// Demo user - simulated login
const DEMO_USER = {
  id: 1,
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'super-admin',
  permissions: ['all'],
};

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    // Simple demo login - any email/password works
    if (email && password) {
      const user = {
        ...DEMO_USER,
        email,
        name: email.split('@')[0],
      };
      sessionStorage.setItem('user', JSON.stringify(user));
      return { success: true, redirectTo: '/' };
    }
    
    return {
      success: false,
      error: {
        name: 'LoginError',
        message: 'Please enter email and password',
      },
    };
  },

  logout: async () => {
    sessionStorage.removeItem('user');
    return { success: true, redirectTo: '/login' };
  },

  check: async () => {
    const user = sessionStorage.getItem('user');
    if (user) {
      return { authenticated: true };
    }
    return {
      authenticated: false,
      redirectTo: '/login',
    };
  },

  getPermissions: async () => {
    const user = sessionStorage.getItem('user');
    if (user) {
      const parsed = JSON.parse(user);
      return {
        role: parsed.role || 'user',
        permissions: parsed.permissions || [],
      };
    }
    return null;
  },

  getIdentity: async () => {
    const user = sessionStorage.getItem('user');
    if (user) {
      const parsed = JSON.parse(user);
      return {
        id: parsed.id,
        name: parsed.name,
        email: parsed.email,
        role: parsed.role,
      };
    }
    return null;
  },

  onError: async (error) => {
    const err = error as { response?: { status?: number } };
    if (err.response?.status === 401) {
      return { logout: true, redirectTo: '/login' };
    }
    return { error };
  },
};
