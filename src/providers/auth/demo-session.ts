import { z } from 'zod';
import { readDemoDb } from '@/lib/demo-db';
import { readJson, writeJson } from '@/lib/storage';
import type { User } from '@/types';

const SESSION_KEY = 'starterkit:demo-session';
const sessionSchema = z.object({ userId: z.number() });

/** Only the id is stored. Role and permissions are always looked up again. */
export function setDemoSession(userId: number): void {
  writeJson(sessionStorage, SESSION_KEY, { userId });
}

export function clearDemoSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getDemoSessionUser(): User | null {
  const session = readJson(sessionStorage, SESSION_KEY, sessionSchema);
  if (!session) return null;
  const user = readDemoDb().users.find((item) => item.id === session.userId);
  return user?.status === 'active' ? user : null;
}
