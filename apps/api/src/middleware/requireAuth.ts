import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../../../../database/src/db';
import { sessions, users } from '../../../../database/src/schema';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const sid = req.cookies?.sid;
    if (!sid) return res.status(401).json({ error: 'UNAUTHENTICATED' });
    const [row] = await db.select({ user: users }).from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, sid), gt(sessions.expiresAt, new Date())));
    if (!row) return res.status(401).json({ error: 'SESSION_EXPIRED' });
    req.user = row.user;
    next();
  } catch (error) {
    next(error);
  }
}
