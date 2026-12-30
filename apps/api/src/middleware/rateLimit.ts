import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'RATE_LIMITED', message: 'Too many attempts. Try again in a minute.' },
});

export const transactionLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const userId = (req as typeof req & { user?: { id: string } }).user?.id;
    return userId ? `user:${userId}` : `ip:${ipKeyGenerator(req.ip ?? 'unknown')}`;
  },
  message: { error: 'RATE_LIMITED', message: 'Slow down a little.' },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `ip:${ipKeyGenerator(req.ip ?? 'unknown')}:email:${String(req.body?.email ?? '').trim().toLowerCase()}`,
  message: { error: 'RATE_LIMITED', message: 'Too many login attempts for this account.' },
});
