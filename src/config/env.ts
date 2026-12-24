import { z } from 'zod';

/** Docker build args and `.env` files turn "not set" into an empty string. */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const url = z.preprocess(
  emptyToUndefined,
  z
    .url({ protocol: /^https?$/ })
    .transform((value) => value.replace(/\/+$/, ''))
    .optional(),
);

const DEFAULT_API_URL = 'http://localhost:8000/api/v1';

const envSchema = z
  .object({
    VITE_DATA_PROVIDER: z.preprocess(
      emptyToUndefined,
      z.enum(['demo', 'dummyjson', 'rest']).default('demo'),
    ),
    VITE_AUTH_PROVIDER: z.preprocess(emptyToUndefined, z.enum(['demo', 'rest']).optional()),
    VITE_AUTH_MODE: z.preprocess(emptyToUndefined, z.enum(['cookie', 'token']).default('cookie')),
    VITE_API_URL: url,
    VITE_BACKEND_URL: url,
  })
  .transform(({ VITE_API_URL: apiUrl = DEFAULT_API_URL, ...raw }) => ({
    dataProvider: raw.VITE_DATA_PROVIDER,
    authProvider: raw.VITE_AUTH_PROVIDER ?? (raw.VITE_DATA_PROVIDER === 'rest' ? 'rest' : 'demo'),
    authMode: raw.VITE_AUTH_MODE,
    apiUrl,
    // A fixed default would point a deployed app at the visitor's own computer.
    backendUrl: raw.VITE_BACKEND_URL ?? new URL(apiUrl).origin,
  }))
  .refine((env) => !(env.dataProvider === 'rest' && env.authProvider === 'demo'), {
    message: 'VITE_AUTH_PROVIDER=demo cannot be combined with VITE_DATA_PROVIDER=rest.',
  });

export type Env = z.output<typeof envSchema>;

/** Validates the build-time environment and fails loudly instead of half-working. */
export function parseEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env = parseEnv(import.meta.env);

/** True when sign-in is simulated in the browser. Never use this with real data. */
export const isDemoAuth = env.authProvider === 'demo';
