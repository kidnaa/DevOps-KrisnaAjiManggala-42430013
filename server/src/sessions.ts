import { randomBytes } from 'node:crypto';
import type { AuthUser } from './middleware.js';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map<string, { user: AuthUser; expiresAt: number }>();

export function createSession(user: AuthUser): string {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(id);
  }

  const id = randomBytes(32).toString('hex');
  sessions.set(id, { user, expiresAt: now + SESSION_TTL_MS });
  return id;
}

export function getSession(id: string): AuthUser | null {
  const session = sessions.get(id);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(id);
    return null;
  }
  return session.user;
}

export function deleteSession(id: string): void {
  sessions.delete(id);
}
