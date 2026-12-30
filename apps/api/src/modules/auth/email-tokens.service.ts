import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../../../../../database/src/db';
import { emailTokens, users } from '../../../../../database/src/schema';

type TokenPurpose = 'verify_email' | 'reset_password';
const hashToken = (raw: string) => createHash('sha256').update(raw).digest('hex');

export async function issueToken(userId: string, purpose: TokenPurpose) {
  const raw = randomBytes(32).toString('hex');
  await db.insert(emailTokens).values({ userId, tokenHash: hashToken(raw), purpose, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
  return raw;
}

export async function consumeToken(raw: string, purpose: TokenPurpose) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(emailTokens).where(and(eq(emailTokens.tokenHash, hashToken(raw)),
      eq(emailTokens.purpose, purpose), gt(emailTokens.expiresAt, new Date()), isNull(emailTokens.usedAt))).for('update');
    if (!row) return null;
    await tx.update(emailTokens).set({ usedAt: new Date() }).where(and(eq(emailTokens.id, row.id), isNull(emailTokens.usedAt)));
    if (purpose === 'verify_email') {
      await tx.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, row.userId));
    }
    return row.userId;
  });
}
