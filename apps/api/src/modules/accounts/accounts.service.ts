import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../../../../database/src/db';
import { accountEntries, currencies, financialTransactions, savingsAccounts } from '../../../../../database/src/schema';
import { formatMoney, toMinor } from '../../../../../packages/shared/src/money';

export class AccountError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}

async function owned(userId: string, id: string) {
  const [account] = await db.select().from(savingsAccounts).where(and(eq(savingsAccounts.id, id), eq(savingsAccounts.userId, userId)));
  if (!account) throw new AccountError('ACCOUNT_NOT_FOUND', 'Account not found', 404);
  return account;
}
async function balance(userId: string, id: string, executor: any = db): Promise<bigint> {
  const [row] = await executor.select({ total: sql<string>`COALESCE(SUM(${accountEntries.amountMinor}), 0)` })
    .from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id))
    .where(and(eq(accountEntries.accountId, id), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}
function mapAccount(a: typeof savingsAccounts.$inferSelect, bal: bigint) {
  return { id: a.id, name: a.name, currencyCode: a.currencyCode, accountType: a.accountType, status: a.status,
    balanceMinor: bal.toString(), formatted: formatMoney(bal, a.currencyCode), createdAt: a.createdAt };
}
export async function listAccounts(userId: string) {
  const rows = await db.select().from(savingsAccounts).where(eq(savingsAccounts.userId, userId)).orderBy(desc(savingsAccounts.createdAt));
  return Promise.all(rows.map(async (a) => mapAccount(a, await balance(userId, a.id))));
}
export async function getAccount(userId: string, id: string) {
  const account = await owned(userId, id);
  const [bal, rows] = await Promise.all([
    balance(userId, id),
    db.select({ transactionId: accountEntries.transactionId, amountMinor: accountEntries.amountMinor,
      currencyCode: accountEntries.currencyCode, type: financialTransactions.type, description: financialTransactions.description,
      occurredAt: financialTransactions.occurredAt, status: financialTransactions.status })
      .from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id))
      .where(and(eq(accountEntries.accountId, id), eq(financialTransactions.userId, userId)))
      .orderBy(desc(financialTransactions.occurredAt)).limit(50),
  ]);
  return { account: { id: account.id, name: account.name, currencyCode: account.currencyCode, accountType: account.accountType,
      balanceMinor: bal.toString(), formatted: formatMoney(bal, account.currencyCode),
      status: account.status, createdAt: account.createdAt }, balanceMinor: bal.toString(), formatted: formatMoney(bal, account.currencyCode),
    entries: rows.map((e) => ({ transactionId: e.transactionId, type: e.type, status: e.status, description: e.description,
      occurredAt: e.occurredAt, amountMinor: e.amountMinor.toString(), formatted: formatMoney(e.amountMinor, e.currencyCode) })) };
}
export async function createAccount(userId: string, input: { name: string; currencyCode: string; accountType: string; openingBalance: string }) {
  const [currency] = await db.select().from(currencies).where(eq(currencies.code, input.currencyCode));
  if (!currency) throw new AccountError('UNKNOWN_CURRENCY', 'Unsupported currency', 400);
  let opening: bigint;
  try { opening = toMinor(input.openingBalance, input.currencyCode); }
  catch { throw new AccountError('INVALID_AMOUNT', 'Opening balance has too many decimal places', 400); }
  if (opening < 0n) throw new AccountError('NEGATIVE_OPENING', 'Opening balance cannot be negative', 400);
  const account = await db.transaction(async (tx) => {
    const [created] = await tx.insert(savingsAccounts).values({ userId, name: input.name, currencyCode: input.currencyCode,
      accountType: input.accountType, status: 'active' }).returning();
    if (opening > 0n) {
      const [transaction] = await tx.insert(financialTransactions).values({ userId, type: 'deposit', description: 'Opening balance',
        idempotencyKey: `opening-${created.id}` }).returning();
      await tx.insert(accountEntries).values({ transactionId: transaction.id, accountId: created.id, amountMinor: opening, currencyCode: input.currencyCode });
    }
    return created;
  });
  return mapAccount(account, opening);
}
export async function updateAccount(userId: string, id: string, input: { name?: string; accountType?: string; status?: string }) {
  const updates: Partial<typeof savingsAccounts.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.accountType !== undefined) updates.accountType = input.accountType;
  if (input.status !== undefined) updates.status = input.status as 'active' | 'archived';
  if (input.status === 'archived') {
    await db.transaction(async (tx) => {
      const [account] = await tx.select().from(savingsAccounts).where(and(eq(savingsAccounts.id, id), eq(savingsAccounts.userId, userId))).for('update');
      if (!account) throw new AccountError('ACCOUNT_NOT_FOUND', 'Account not found', 404);
      if (await balance(userId, id, tx) !== 0n) throw new AccountError('ARCHIVE_NON_ZERO_BALANCE', 'Account balance must be zero before archiving', 422);
      await tx.update(savingsAccounts).set(updates).where(eq(savingsAccounts.id, id));
    });
  } else {
    const account = await owned(userId, id);
    await db.update(savingsAccounts).set(updates).where(eq(savingsAccounts.id, account.id));
  }
  return mapAccount(await owned(userId, id), await balance(userId, id));
}
export async function deleteAccount(userId: string, id: string) {
  await db.transaction(async (tx) => {
    const [account] = await tx.select().from(savingsAccounts).where(and(eq(savingsAccounts.id, id), eq(savingsAccounts.userId, userId))).for('update');
    if (!account) throw new AccountError('ACCOUNT_NOT_FOUND', 'Account not found', 404);
    const [row] = await tx.select({ count: sql<string>`COUNT(*)` }).from(accountEntries).where(eq(accountEntries.accountId, id));
    if (Number(row?.count ?? '0') > 0) throw new AccountError('HAS_ENTRIES', 'Account has transaction history — archive it instead of deleting.', 422);
    if (await balance(userId, id, tx) !== 0n) throw new AccountError('NON_ZERO_BALANCE', 'Balance must be zero', 422);
    await tx.delete(savingsAccounts).where(eq(savingsAccounts.id, id));
  });
}
