import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../../../../database/src/db';
import {
  accountEntries, financialTransactions, goalAllocations, savingsAccounts, savingsGoals,
} from '../../../../database/src/schema';
import { formatMoney, toMinor } from '../../../../packages/shared/src/money';
import { Errors, LedgerError } from './ledger.errors';
import { checkMilestones } from './notifications.service';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function getAccountBalanceMinor(tx: Tx, userId: string, accountId: string): Promise<bigint> {
  const [row] = await tx.select({ total: sql<string>`COALESCE(SUM(${accountEntries.amountMinor}), 0)` })
    .from(accountEntries)
    .innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id))
    .where(and(eq(accountEntries.accountId, accountId), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}

export async function getGoalAllocatedMinor(tx: Tx, userId: string, goalId: string): Promise<bigint> {
  const [row] = await tx.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` })
    .from(goalAllocations)
    .innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
    .where(and(eq(goalAllocations.goalId, goalId), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}

async function getOwnedAccount(tx: Tx, userId: string, accountId: string) {
  const [account] = await tx.select().from(savingsAccounts)
    .where(and(eq(savingsAccounts.id, accountId), eq(savingsAccounts.userId, userId)));
  if (!account) throw Errors.accountNotFound();
  if (account.status === 'archived') throw new LedgerError('ACCOUNT_ARCHIVED', 'Account is archived', 422);
  return account;
}

async function getOwnedGoal(tx: Tx, userId: string, goalId: string) {
  const [goal] = await tx.select().from(savingsGoals)
    .where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.userId, userId)));
  if (!goal) throw Errors.goalNotFound();
  if (goal.status === 'archived') throw new LedgerError('GOAL_ARCHIVED', 'Goal is archived', 422);
  return goal;
}

async function findByIdempotencyKey(tx: Tx, userId: string, key?: string) {
  if (!key) return null;
  const [existing] = await tx.select().from(financialTransactions).where(and(
    eq(financialTransactions.userId, userId), eq(financialTransactions.idempotencyKey, key),
  ));
  return existing ?? null;
}

export interface DepositInput {
  userId: string; accountId: string; amount: string; description?: string;
  occurredAt?: Date; goalId?: string; idempotencyKey?: string;
}

export async function recordDeposit(input: DepositInput) {
  const result = await db.transaction(async (tx) => {
    const prior = await findByIdempotencyKey(tx, input.userId, input.idempotencyKey);
    if (prior) return { transaction: prior, replayed: true };
    let account = await getOwnedAccount(tx, input.userId, input.accountId);
    await tx.execute(sql`SELECT id FROM savings_accounts WHERE id = ${account.id} FOR UPDATE`);
    account = await getOwnedAccount(tx, input.userId, account.id);
    const amountMinor = toMinor(input.amount, account.currencyCode);
    if (amountMinor <= 0n) throw Errors.amountNotPositive();
    const goal = input.goalId ? await getOwnedGoal(tx, input.userId, input.goalId) : null;
    if (goal && goal.currencyCode !== account.currencyCode) throw Errors.currencyMismatch(account.currencyCode, goal.currencyCode);

    const [transaction] = await tx.insert(financialTransactions).values({
      userId: input.userId, type: 'deposit', description: input.description ?? 'Deposit',
      occurredAt: input.occurredAt ?? new Date(), idempotencyKey: input.idempotencyKey ?? null,
    }).returning();
    await tx.insert(accountEntries).values({
      transactionId: transaction.id, accountId: account.id, amountMinor, currencyCode: account.currencyCode,
    });
    if (goal) await tx.insert(goalAllocations).values({
      goalId: goal.id, transactionId: transaction.id, amountMinor, currencyCode: goal.currencyCode,
    });
    return { transaction, replayed: false };
  });
  if (input.goalId && !result.replayed) {
    void checkMilestones(input.userId, input.goalId).catch((error: unknown) => console.error('milestone check failed:', error));
  }
  return result;
}

export interface WithdrawalInput extends Omit<DepositInput, 'goalId'> { goalId?: string }

export async function recordWithdrawal(input: WithdrawalInput) {
  return db.transaction(async (tx) => {
    const prior = await findByIdempotencyKey(tx, input.userId, input.idempotencyKey);
    if (prior) return { transaction: prior, replayed: true };
    const account = await getOwnedAccount(tx, input.userId, input.accountId);
    const amountMinor = toMinor(input.amount, account.currencyCode);
    if (amountMinor <= 0n) throw Errors.amountNotPositive();
    await tx.execute(sql`SELECT id FROM savings_accounts WHERE id = ${account.id} FOR UPDATE`);
    await getOwnedAccount(tx, input.userId, account.id);
    if (await getAccountBalanceMinor(tx, input.userId, account.id) < amountMinor) throw Errors.insufficientFunds();

    const goal = input.goalId ? await getOwnedGoal(tx, input.userId, input.goalId) : null;
    if (goal) {
      if (goal.currencyCode !== account.currencyCode) throw Errors.currencyMismatch(account.currencyCode, goal.currencyCode);
      if (await getGoalAllocatedMinor(tx, input.userId, goal.id) < amountMinor) throw Errors.insufficientGoalAllocation();
    }
    const [transaction] = await tx.insert(financialTransactions).values({
      userId: input.userId, type: 'withdrawal', description: input.description ?? 'Withdrawal',
      occurredAt: input.occurredAt ?? new Date(), idempotencyKey: input.idempotencyKey ?? null,
    }).returning();
    await tx.insert(accountEntries).values({
      transactionId: transaction.id, accountId: account.id, amountMinor: -amountMinor, currencyCode: account.currencyCode,
    });
    if (goal) await tx.insert(goalAllocations).values({
      goalId: goal.id, transactionId: transaction.id, amountMinor: -amountMinor, currencyCode: goal.currencyCode,
    });
    return { transaction, replayed: false };
  });
}

export interface TransferInput {
  userId: string; fromAccountId: string; toAccountId: string; amount: string;
  description?: string; occurredAt?: Date; idempotencyKey?: string;
}

export async function recordTransfer(input: TransferInput) {
  return db.transaction(async (tx) => {
    const prior = await findByIdempotencyKey(tx, input.userId, input.idempotencyKey);
    if (prior) return { transaction: prior, replayed: true };
    if (input.fromAccountId === input.toAccountId) throw new LedgerError('SAME_ACCOUNT', 'Cannot transfer to the same account');
    const lockIds = [input.fromAccountId, input.toAccountId].sort();
    await tx.execute(sql`SELECT id FROM savings_accounts WHERE id IN (${lockIds[0]}, ${lockIds[1]}) ORDER BY id FOR UPDATE`);
    const from = await getOwnedAccount(tx, input.userId, input.fromAccountId);
    const to = await getOwnedAccount(tx, input.userId, input.toAccountId);
    if (from.currencyCode !== to.currencyCode) throw Errors.currencyMismatch(from.currencyCode, to.currencyCode);
    const amountMinor = toMinor(input.amount, from.currencyCode);
    if (amountMinor <= 0n) throw Errors.amountNotPositive();
    if (await getAccountBalanceMinor(tx, input.userId, from.id) < amountMinor) throw Errors.insufficientFunds();
    const [transaction] = await tx.insert(financialTransactions).values({
      userId: input.userId, type: 'transfer',
      description: input.description ?? `Transfer ${from.name} → ${to.name}`,
      occurredAt: input.occurredAt ?? new Date(), idempotencyKey: input.idempotencyKey ?? null,
    }).returning();
    await tx.insert(accountEntries).values([
      { transactionId: transaction.id, accountId: from.id, amountMinor: -amountMinor, currencyCode: from.currencyCode },
      { transactionId: transaction.id, accountId: to.id, amountMinor, currencyCode: to.currencyCode },
    ]);
    return { transaction, replayed: false };
  });
}

export async function reverseTransaction(input: { userId: string; transactionId: string; idempotencyKey?: string }) {
  return db.transaction(async (tx) => {
    const prior = await findByIdempotencyKey(tx, input.userId, input.idempotencyKey);
    if (prior) return { transaction: prior, replayed: true };
    const [original] = await tx.select().from(financialTransactions).where(and(
      eq(financialTransactions.id, input.transactionId), eq(financialTransactions.userId, input.userId),
    )).for('update');
    if (!original) throw Errors.txnNotFound();
    if (original.type === 'reversal') throw Errors.cannotReverseReversal();
    if (original.status === 'reversed' || original.reversedByTransactionId) throw Errors.alreadyReversed();
    const entries = await tx.select().from(accountEntries).where(eq(accountEntries.transactionId, original.id));
    if (!entries.length) throw new LedgerError('NO_ENTRIES', 'Transaction has no entries to reverse', 422);
    const accountIds = [...new Set(entries.map((entry) => entry.accountId))].sort();
    for (const id of accountIds) await tx.execute(sql`SELECT id FROM savings_accounts WHERE id = ${id} FOR UPDATE`);
    for (const entry of entries) {
      if (await getAccountBalanceMinor(tx, input.userId, entry.accountId) - entry.amountMinor < 0n) {
        throw Errors.insufficientFunds();
      }
    }
    const allocations = await tx.select().from(goalAllocations).where(eq(goalAllocations.transactionId, original.id));
    const [reversal] = await tx.insert(financialTransactions).values({
      userId: input.userId, type: 'reversal', description: `Reversal of ${original.type} (${original.id.slice(0, 8)})`,
      reversesTransactionId: original.id, idempotencyKey: input.idempotencyKey ?? null,
    }).returning();
    await tx.insert(accountEntries).values(entries.map((entry) => ({
      transactionId: reversal.id, accountId: entry.accountId, amountMinor: -entry.amountMinor, currencyCode: entry.currencyCode,
    })));
    if (allocations.length) await tx.insert(goalAllocations).values(allocations.map((allocation) => ({
      goalId: allocation.goalId, transactionId: reversal.id, amountMinor: -allocation.amountMinor, currencyCode: allocation.currencyCode,
    })));
    await tx.update(financialTransactions).set({ status: 'reversed', reversedByTransactionId: reversal.id })
      .where(eq(financialTransactions.id, original.id));
    return { transaction: reversal, replayed: false };
  });
}

export async function allocateToGoal(input: { userId: string; goalId: string; transactionId: string; amount: string }) {
  return db.transaction(async (tx) => {
    const [transaction] = await tx.select().from(financialTransactions).where(and(
      eq(financialTransactions.id, input.transactionId), eq(financialTransactions.userId, input.userId),
    )).for('update');
    if (!transaction) throw Errors.txnNotFound();
    if (transaction.type !== 'deposit') throw Errors.invalidAllocation();
    const goal = await getOwnedGoal(tx, input.userId, input.goalId);
    const amountMinor = toMinor(input.amount, goal.currencyCode);
    if (amountMinor <= 0n) throw Errors.amountNotPositive();
    const [depositEntry] = await tx.select().from(accountEntries).where(eq(accountEntries.transactionId, transaction.id));
    if (!depositEntry) throw Errors.invalidAllocation();
    if (depositEntry.currencyCode !== goal.currencyCode) throw Errors.currencyMismatch(depositEntry.currencyCode, goal.currencyCode);
    const [sum] = await tx.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` })
      .from(goalAllocations).where(eq(goalAllocations.transactionId, transaction.id));
    if (BigInt(sum?.total ?? '0') + amountMinor > depositEntry.amountMinor) {
      throw new LedgerError('ALLOCATION_EXCEEDS_DEPOSIT', 'Total allocations exceed deposit amount', 422);
    }
    const [allocation] = await tx.insert(goalAllocations).values({
      goalId: goal.id, transactionId: transaction.id, amountMinor, currencyCode: goal.currencyCode,
    }).returning();
    return { allocation };
  });
}

export async function getDashboardSummary(userId: string, displayCurrency: string) {
  const accounts = await db.select().from(savingsAccounts).where(eq(savingsAccounts.userId, userId));
  const accountBalances = await Promise.all(accounts.map(async (account) => ({
    ...account, balanceMinor: (await getAccountBalanceMinor(db as unknown as Tx, userId, account.id)).toString(),
  })));
  const goals = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId));
  const goalProgress = await Promise.all(goals.map(async (goal) => ({
    ...goal, allocatedMinor: (await getGoalAllocatedMinor(db as unknown as Tx, userId, goal.id)).toString(),
  })));
  const [monthly] = await db.select({
    deposits: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} > 0 THEN ${accountEntries.amountMinor} ELSE 0 END), 0)`,
    withdrawals: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} < 0 THEN -${accountEntries.amountMinor} ELSE 0 END), 0)`,
  }).from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id)).where(and(
    eq(financialTransactions.userId, userId), eq(accountEntries.currencyCode, displayCurrency),
    sql`${financialTransactions.occurredAt} >= NOW() - INTERVAL '30 days'`,
  ));
  return { accountBalances, goalProgress, last30Days: {
    depositsMinor: monthly?.deposits ?? '0', withdrawalsMinor: monthly?.withdrawals ?? '0', currency: displayCurrency,
  } };
}

export async function listTransactions(userId: string, filters: {
  accountId?: string; goalId?: string; type?: string; from?: string; to?: string; page: number; pageSize: number;
}) {
  const conditions = [eq(financialTransactions.userId, userId)];
  if (filters.type) conditions.push(eq(financialTransactions.type, filters.type as typeof financialTransactions.$inferSelect.type));
  if (filters.from) conditions.push(sql`${financialTransactions.occurredAt} >= ${new Date(filters.from)}`);
  if (filters.to) conditions.push(sql`${financialTransactions.occurredAt} <= ${new Date(filters.to)}`);
  if (filters.accountId) conditions.push(sql`EXISTS (SELECT 1 FROM account_entries ae WHERE ae.transaction_id = ${financialTransactions.id} AND ae.account_id = ${filters.accountId})`);
  if (filters.goalId) conditions.push(sql`EXISTS (SELECT 1 FROM goal_allocations ga WHERE ga.transaction_id = ${financialTransactions.id} AND ga.goal_id = ${filters.goalId})`);
  const rows = await db.select().from(financialTransactions).where(and(...conditions))
    .orderBy(desc(financialTransactions.occurredAt)).limit(filters.pageSize).offset((filters.page - 1) * filters.pageSize);
  const ids = rows.map((row) => row.id);
  const entries = ids.length ? await db.select({
    transactionId: accountEntries.transactionId,
    accountId: accountEntries.accountId,
    amountMinor: accountEntries.amountMinor,
    currencyCode: accountEntries.currencyCode,
    accountName: savingsAccounts.name,
  }).from(accountEntries)
    .innerJoin(savingsAccounts, and(
      eq(accountEntries.accountId, savingsAccounts.id), eq(savingsAccounts.userId, userId),
    )).where(inArray(accountEntries.transactionId, ids)) : [];
  const byTransaction = new Map<string, typeof entries>();
  for (const entry of entries) byTransaction.set(entry.transactionId, [...(byTransaction.get(entry.transactionId) ?? []), entry]);
  return rows.map((row) => ({
    ...row,
    entries: (byTransaction.get(row.id) ?? []).map((entry) => ({
      ...entry,
      amountMinor: entry.amountMinor.toString(),
      formatted: formatMoney(entry.amountMinor, entry.currencyCode),
    })),
  }));
}
