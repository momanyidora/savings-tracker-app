import { Router, type Request, type Response } from 'express';
import { eq } from 'drizzle-orm';
import { z, ZodError } from 'zod';
import { db } from '../../../../../database/src/db';
import { users } from '../../../../../database/src/schema';
import { requireAuth } from '../../middleware/requireAuth';
import { changePasswordSchema, loginSchema, registerSchema, updatePreferencesSchema } from './auth.schemas';
import { AuthError, changePassword, destroySession, getMe, login, register, resetPasswordWithToken, updatePreferences, validateSession } from './auth.service';
import { authLimiter, loginLimiter } from '../../middleware/rateLimit';
import { issueToken, consumeToken } from './email-tokens.service';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../services/email.service';

const router = Router();
const secureCookie = process.env.NODE_ENV === 'production';
const cookieSameSite = secureCookie && process.env.COOKIE_SAME_SITE === 'none' ? 'none' as const : 'lax' as const;
const cookieOptions = { httpOnly: true, secure: secureCookie, sameSite: cookieSameSite, path: '/', maxAge: 30 * 86400000 };
type AuthRequest = Request & { user: { id: string } };

function handleError(res: Response, error: unknown) {
  if (error instanceof AuthError) return res.status(error.status).json({ error: error.code, message: error.message });
  if (error instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', issues: error.issues });
  console.error(error);
  return res.status(500).json({ error: 'INTERNAL_ERROR' });
}

router.post('/register', authLimiter, async (req, res) => {
  try {
    const result = await register(registerSchema.parse(req.body));
    try {
      const rawToken = await issueToken(result.user.id, 'verify_email');
      const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
      void sendVerificationEmail(result.user.email, `${webOrigin}/verify-email?token=${encodeURIComponent(rawToken)}`)
        .catch((error: unknown) => console.error('verification email send failed', error));
    } catch (error) { console.error('verification token issue failed', error); }
    res.cookie('sid', result.sessionId, cookieOptions);
    return res.status(201).json({ user: result.user });
  } catch (error) { return handleError(res, error); }
});

router.post('/verify-email', authLimiter, async (req, res) => {
  try {
    const input = z.object({ token: z.string().min(32).max(256) }).parse(req.body);
    const userId = await consumeToken(input.token, 'verify_email');
    if (!userId) return res.status(400).json({ error: 'INVALID_TOKEN' });
    return res.json({ ok: true });
  } catch (error) { return handleError(res, error); }
});

router.post('/resend-verification', authLimiter, requireAuth, async (req, res) => {
  try {
    const user = await getMe((req as AuthRequest).user.id);
    if (user.emailVerifiedAt) return res.json({ ok: true, message: 'Email is already verified.' });
    const rawToken = await issueToken(user.id, 'verify_email');
    const origin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
    void sendVerificationEmail(user.email, `${origin}/verify-email?token=${encodeURIComponent(rawToken)}`)
      .catch((error: unknown) => console.error('verification email send failed', error));
    return res.json({ ok: true, message: 'Verification email sent.' });
  } catch (error) { return handleError(res, error); }
});

router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = z.object({ email: z.string().email().max(255).trim().toLowerCase() }).parse(req.body);
    const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email));
    if (user) {
      const rawToken = await issueToken(user.id, 'reset_password');
      const origin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
      void sendPasswordResetEmail(user.email, `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`)
        .catch((error: unknown) => console.error('password reset email send failed', error));
    }
    return res.json({ ok: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (error) { return handleError(res, error); }
});

router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const input = z.object({
      token: z.string().min(32).max(256),
      newPassword: z.string().min(8).max(128).regex(/[a-zA-Z]/).regex(/[0-9]/),
    }).parse(req.body);
    const reset = await resetPasswordWithToken(input);
    if (!reset) return res.status(400).json({ error: 'INVALID_TOKEN', message: 'Invalid or expired reset token' });
    return res.json({ ok: true, message: 'Password reset. Please log in.' });
  } catch (error) { return handleError(res, error); }
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const result = await login(loginSchema.parse(req.body));
    res.cookie('sid', result.sessionId, cookieOptions);
    return res.json({ user: result.user });
  } catch (error) { return handleError(res, error); }
});

router.post('/logout', async (req, res) => {
  try {
    const sid = req.cookies?.sid;
    if (sid) await destroySession(sid);
    res.clearCookie('sid', { httpOnly: true, secure: secureCookie, sameSite: cookieSameSite, path: '/' });
    return res.json({ ok: true });
  } catch (error) { return handleError(res, error); }
});

router.get('/me', async (req, res) => {
  try {
    const user = req.cookies?.sid ? await validateSession(req.cookies.sid) : null;
    return user ? res.json({ user }) : res.status(401).json({ error: 'UNAUTHENTICATED' });
  } catch (error) { return handleError(res, error); }
});

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const input = changePasswordSchema.parse(req.body);
    await changePassword({ userId: (req as AuthRequest).user.id, ...input });
    res.clearCookie('sid', { httpOnly: true, secure: secureCookie, sameSite: cookieSameSite, path: '/' });
    return res.json({ ok: true, message: 'Password changed. Please log in again.' });
  } catch (error) { return handleError(res, error); }
});

router.patch('/preferences', requireAuth, async (req, res) => {
  try {
    const input = updatePreferencesSchema.parse(req.body);
    const user = await updatePreferences({ userId: (req as AuthRequest).user.id, ...input });
    return res.json({ user });
  } catch (error) { return handleError(res, error); }
});

router.get('/profile', requireAuth, async (req, res) => {
  try { return res.json({ user: await getMe((req as AuthRequest).user.id) }); }
  catch (error) { return handleError(res, error); }
});

export default router;
