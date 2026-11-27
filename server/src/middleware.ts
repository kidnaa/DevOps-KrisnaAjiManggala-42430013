import type { Request, Response, NextFunction } from 'express';
import { getSession } from './sessions.js';

export type AuthUser = { id: number; role: string };

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const sessionId = req.get('X-Session-ID');
  const user = sessionId ? getSession(sessionId) : null;
  if (!user) {
    return res.status(401).json({ message: 'Belum login' });
  }
  res.locals['user'] = user;
  next();
}

export function requireRole(...roles: string[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals['user'] as AuthUser | undefined;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ message: 'Tidak punya akses' });
    }
    next();
  };
}