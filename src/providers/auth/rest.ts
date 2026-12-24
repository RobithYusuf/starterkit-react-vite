import type { AuthProvider, HttpError } from '@refinedev/core';
import { env } from '@/config/env';
import { api, fetchCsrfCookie, tokenStorage, toHttpError } from '@/lib/http';
import { clearPrivateCache, markSignedOut, reloadPrivateCache } from '@/lib/query-client';
import type { Identity } from '@/types';

interface MeResponse {
  user: Identity;
  permissions: string[];
}

/** 401 is "not signed in", 419 is Laravel's "session expired". */
const SESSION_ENDED = new Set([401, 419]);

/** How long a changed role or a revoked session may go unnoticed in the UI. */
const SESSION_TTL = 30_000;

/** One `/auth/me` request serves check, identity and permissions. */
let session: Promise<MeResponse> | null = null;
let loadedAt = 0;
let userId: Identity['id'] | null = null;

/** A wrong `VITE_API_URL` often answers 200 with a web page, which is not a session. */
function parseSession(body: unknown): MeResponse {
  const { user, permissions } = (body as { data?: Partial<MeResponse> } | null)?.data ?? {};
  if (!user || typeof user !== 'object' || !Array.isArray(permissions)) {
    throw {
      statusCode: 502,
      message: 'The answer of /auth/me is not valid. Check VITE_API_URL and the format in the README.',
    } satisfies HttpError;
  }
  return { user, permissions };
}

function loadSession(): Promise<MeResponse> {
  if (session && Date.now() - loadedAt < SESSION_TTL) return session;
  const request = api
    .get<unknown>('/auth/me')
    .then((response) => {
      const me = parseSession(response.data);
      if (session === request) {
        // Somebody else signed in from another tab, which shares the cookie.
        if (userId !== null && userId !== me.user.id) reloadPrivateCache();
        userId = me.user.id;
      }
      return me;
    })
    .catch((error: HttpError) => {
      // Do not cache failures, but leave a newer request alone.
      if (session === request) {
        session = null;
        if (SESSION_ENDED.has(error.statusCode)) endSession();
      }
      throw error;
    });
  session = request;
  loadedAt = Date.now();
  return request;
}

function forgetSession(): void {
  session = null;
  userId = null;
  tokenStorage.clear();
  clearPrivateCache();
}

/** The server ended the session, so there is nothing left to sign out from. */
function endSession(): void {
  forgetSession();
  markSignedOut();
}

const failure = (name: string, error: unknown) => {
  const { message, errors } = error as HttpError;
  // `errors` marks the fields of the form that sent the request.
  return { success: false, error: { name, message: message ?? toHttpError(error).message, errors } };
};

export const restAuthProvider: AuthProvider = {
  login: async ({ email, password }: { email: string; password: string }) => {
    try {
      forgetSession();
      await fetchCsrfCookie();
      const { data } = await api.post<{ data?: { token?: string } }>('/auth/login', {
        email,
        password,
      });
      if (env.authMode === 'token') {
        const token = data.data?.token;
        if (!token) throw new Error('The server did not return an access token.');
        tokenStorage.set(token);
      }
      // No `redirectTo`: `LoginRoute` opens the requested page.
      return { success: true };
    } catch (error) {
      return failure('Sign in failed', error);
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      // An expired session is already signed out. Anything else must be reported,
      // because in cookie mode the server session would still be alive.
      if (!SESSION_ENDED.has((error as HttpError).statusCode)) {
        return failure('Sign out failed', error);
      }
    }
    forgetSession();
    return { success: true, redirectTo: '/login' };
  },

  check: async () => {
    if (env.authMode === 'token' && !tokenStorage.get()) {
      return { authenticated: false, redirectTo: '/login' };
    }
    try {
      await loadSession();
      return { authenticated: true };
    } catch (error) {
      // An unreachable server says nothing about the session, so do not end it.
      if (!SESSION_ENDED.has((error as HttpError).statusCode)) throw error;
      return { authenticated: false, redirectTo: '/login' };
    }
  },

  getIdentity: async () => (await loadSession()).user,

  getPermissions: async () => (await loadSession()).permissions,

  updatePassword: async ({
    current_password,
    password,
    password_confirmation,
  }: {
    current_password?: string;
    password?: string;
    password_confirmation?: string;
  }) => {
    try {
      // Not everything it was given: Refine adds the query string of the page.
      await api.put('/auth/password', { current_password, password, password_confirmation });
      return { success: true, successNotification: { message: 'Password changed' } };
    } catch (error) {
      return failure('Password not changed', error);
    }
  },

  onError: async (error: HttpError) => {
    if (SESSION_ENDED.has(error.statusCode)) endSession();
    return {};
  },
};

/** Makes the next check load `/auth/me` again. */
export function refreshRestSession(): void {
  session = null;
}
