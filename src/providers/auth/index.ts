import { env } from '@/config/env';
import { demoAuthProvider } from './demo';
import { refreshRestSession, restAuthProvider } from './rest';

export const authProvider = env.authProvider === 'rest' ? restAuthProvider : demoAuthProvider;

/**
 * Forgets the cached session. Call it after the signed-in user edits their own
 * profile, then invalidate the identity query. A no-op for demo accounts.
 */
export const refreshSession = refreshRestSession;
