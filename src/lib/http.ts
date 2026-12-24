import type { BaseKey, HttpError } from '@refinedev/core';
import axios, { AxiosError, AxiosHeaders, type AxiosInstance } from 'axios';
import { env } from '@/config/env';

const TOKEN_KEY = 'starterkit:token';

/** Only used when `VITE_AUTH_MODE=token`. Prefer cookie mode, see the README. */
export const tokenStorage = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

interface ErrorBody {
  message?: unknown;
  errors?: Record<string, string | string[]>;
}

/** Converts any thrown value to the error shape that Refine understands. */
export function toHttpError(error: unknown): HttpError {
  if (error instanceof AxiosError) {
    const body = error.response?.data as ErrorBody | undefined;
    const statusCode = error.response?.status ?? 0;
    return {
      statusCode,
      message:
        typeof body?.message === 'string' && body.message
          ? body.message
          : statusCode === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : error.message,
      // Laravel-style 422 payload, picked up by forms as field errors.
      errors: body?.errors,
    };
  }
  return {
    statusCode: 0,
    message: error instanceof Error ? error.message : 'Something went wrong.',
  };
}

/** Ids can come from the address bar, so they must not be able to change the endpoint. */
export function itemPath(resource: string, id: BaseKey): string {
  const segment = encodeURIComponent(id);
  // `encodeURIComponent` keeps dots, and `/users/..` would resolve to the parent.
  if (/^\.{0,2}$/.test(segment)) {
    throw { statusCode: 404, message: 'Not found.' } satisfies HttpError;
  }
  return `/${resource}/${segment}`;
}

function withErrorMapping(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.response.use(undefined, (error: unknown) =>
    axios.isCancel(error) ? Promise.reject(error) : Promise.reject(toHttpError(error)),
  );
  return instance;
}

/** Client for a public, unauthenticated API. Never carries credentials. */
export function createPublicClient(baseURL: string): AxiosInstance {
  return withErrorMapping(axios.create({ baseURL, allowAbsoluteUrls: false, timeout: 15_000 }));
}

/**
 * Client for your own backend.
 *
 * `allowAbsoluteUrls: false` keeps every request on `VITE_API_URL`. Otherwise a
 * URL built from user input could send the session or CSRF token elsewhere.
 */
export const api = withErrorMapping(
  axios.create({
    baseURL: env.apiUrl,
    allowAbsoluteUrls: false,
    timeout: 15_000,
    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    withCredentials: env.authMode === 'cookie',
    withXSRFToken: env.authMode === 'cookie',
  }),
);

api.interceptors.request.use((config) => {
  if (env.authMode === 'token') {
    const token = tokenStorage.get();
    if (token) AxiosHeaders.from(config.headers).set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** Laravel Sanctum: sets the `XSRF-TOKEN` cookie before the first write. */
export async function fetchCsrfCookie(): Promise<void> {
  if (env.authMode !== 'cookie') return;
  await api.get('/sanctum/csrf-cookie', { baseURL: env.backendUrl });
}
