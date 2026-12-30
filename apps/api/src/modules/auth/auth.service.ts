import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull, lt } from 'drizzle-orm';
import { db } from '../../../../../database/src/db';
import { currencies, emailTokens, sessions, users } from '../../../../../database/src/schema';

const BCRYPT_ROUNDS = 12;
const SESSION_TTL_DAYS = 30;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), BCRYPT_ROUNDS);

export class AuthError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); this.name = 'AuthError'; }
}
export interface SafeUser { id: string; email: string; displayCurrency: string; emailVerifiedAt: Date | null; createdAt: Date }
const toSafeUser = (user: typeof users.$inferSelect): SafeUser => ({
  id: user.id, email: user.email, displayCurrency: user.displayCurrency, emailVerifiedAt: user.emailVerifiedAt, createdAt: user.createdAt,
});

async function currencyExists(code: string) {
  const [currency] = await db.select({ code: currencies.code }).from(currencies)
    .where(and(eq(currencies.code, code), eq(currencies.isActive, true)));
  if (!currency) throw new AuthError('UNKNOWN_CURRENCY', `Unsupported currency: ${code}`, 400);
}

async function createSession(userId: string) {
  const sessionId = randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400000);
  await db.insert(sessions).values({ id: sessionId, userId, expiresAt });
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  return sessionId;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: string }).code === '23505';
}

export async function register(input: { email: string; password: string; displayCurrency: string }): Promise<{ user: SafeUser; sessionId: string }> {
  await currencyExists(input.displayCurrency);
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  let user: typeof users.$inferSelect;
  try {
    [user] = await db.insert(users).values({ email: input.email, passwordHash, displayCurrency: input.displayCurrency }).returning();
  } catch (error) {
    if (isUniqueViolation(error)) throw new AuthError('EMAIL_TAKEN', 'An account with that email already exists', 409);
    throw error;
  }
  return { user: toSafeUser(user), sessionId: await createSession(user.id) };
}

export async function login(input: { email: string; password: string }): Promise<{ user: SafeUser; sessionId: string }> {
  const [user] = await db.select().from(users).where(eq(users.email, input.email));
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!valid) throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  return { user: toSafeUser(user), sessionId: await createSession(user.id) };
}

export async function validateSession(sessionId: string): Promise<SafeUser | null> {
  if (!sessionId) return null;
  const [row] = await db.select({ user: users }).from(sessions).innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())));
  return row ? toSafeUser(row.user) : null;
}
export async function destroySession(sessionId: string) {
  if (sessionId) await db.delete(sessions).where(eq(sessions.id, sessionId));
}

export async function changePassword(input: { userId: string; currentPassword: string; newPassword: string }) {
  const [user] = await db.select().from(users).where(eq(users.id, input.userId));
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    throw new AuthError('INVALID_PASSWORD', 'Current password is incorrect', 401);
  }
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, input.userId));
  await db.delete(sessions).where(eq(sessions.userId, input.userId));
}

export async function resetPasswordWithToken(input: { token: string; newPassword: string }): Promise<boolean> {
  const tokenHash = createHash('sha256').update(input.token).digest('hex');
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  return db.transaction(async (tx) => {
    const [token] = await tx.select().from(emailTokens).where(and(
      eq(emailTokens.tokenHash, tokenHash), eq(emailTokens.purpose, 'reset_password'),
      gt(emailTokens.expiresAt, new Date()), isNull(emailTokens.usedAt),
    )).for('update');
    if (!token) return false;
    await tx.update(emailTokens).set({ usedAt: new Date() }).where(eq(emailTokens.id, token.id));
    await tx.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, token.userId));
    await tx.delete(sessions).where(eq(sessions.userId, token.userId));
    return true;
  });
}

export async function updatePreferences(input: { userId: string; displayCurrency: string }): Promise<SafeUser> {
  await currencyExists(input.displayCurrency);
  const [user] = await db.update(users).set({ displayCurrency: input.displayCurrency, updatedAt: new Date() })
    .where(eq(users.id, input.userId)).returning();
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  return toSafeUser(user);
}

export async function getMe(userId: string): Promise<SafeUser> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  return toSafeUser(user);
}
