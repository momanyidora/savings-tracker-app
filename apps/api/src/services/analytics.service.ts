import { and, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import { db } from '../../../../database/src/db';
import {
  accountEntries, financialTransactions, goalAllocations, savingsAccounts, savingsGoals, users,
} from '../../../../database/src/schema';
import { formatMoney } from '../../../../packages/shared/src/money';
import { convertMinor } from './fx.service';

export interface OverviewResult {
  displayCurrency: string;
  totalSavingsMinor: string;
  totalSavingsFormatted: string;
  accountsExcludedByCurrency: number;
  conversionPending: boolean;
  convertedAccountCount: number;
  conversionNotes: { accountId: string; fromCurrency: string; rate: string; fetchedAt: string }[];
  monthDepositsMinor: string;
  monthWithdrawalsMinor: string;
  monthNetMinor: string;
  monthDepositsFormatted: string;
  monthWithdrawalsFormatted: string;
  activeGoals: number;
  completedGoals: number;
  totalGoals: number;
  overallGoalProgressPct: number;
  transactionCount: number;
}
export interface SavingsTrendPoint {
  month: string; label: string; depositsMinor: string; withdrawalsMinor: string;
  netMinor: string; cumulativeMinor: string;
}
export interface ConsistencyResult {
  monthsTracked: number; monthsWithDeposit: number; consistencyPct: number;
  bestMonth: { month: string; depositsMinor: string } | null;
  currentStreakMonths: number; longestStreakMonths: number;
}
export interface GoalPerformanceRow {
  id: string; name: string; currencyCode: string; targetAmountMinor: string;
  allocatedMinor: string; progressPct: number; status: string; targetDate: string | null;
  monthlyPaceNeededMinor: string | null;
}
export interface AccountBalanceRow {
  id: string; name: string; currencyCode: string; accountType: string;
  balanceMinor: string; formatted: string; status: string;
}

const format = (minor: bigint | string, currency: string) => formatMoney(BigInt(minor), currency);
const monthKey = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
const monthLabel = (key: string) => {
  const [, month] = key.split('-');
  return new Date(Date.UTC(2000, Number(month) - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
};

async function getDisplayCurrency(userId: string) {
  const [user] = await db.select({ displayCurrency: users.displayCurrency }).from(users).where(eq(users.id, userId));
  return user?.displayCurrency ?? 'USD';
}

async function accountBalance(userId: string, accountId: string): Promise<bigint> {
  const [row] = await db.select({ total: sql<string>`COALESCE(SUM(${accountEntries.amountMinor}), 0)` })
    .from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id))
    .where(and(eq(accountEntries.accountId, accountId), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}

async function goalAllocated(userId: string, goalId: string): Promise<bigint> {
  const [row] = await db.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` })
    .from(goalAllocations).innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
    .where(and(eq(goalAllocations.goalId, goalId), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}

export async function getOverview(userId: string): Promise<OverviewResult> {
  const displayCurrency = await getDisplayCurrency(userId);
  const accounts = await db.select().from(savingsAccounts).where(eq(savingsAccounts.userId, userId));
  let totalSavings = 0n;
  let excluded = 0;
  let convertedCount = 0;
  const conversionNotes: OverviewResult['conversionNotes'] = [];
  for (const account of accounts) {
    if (account.status === 'archived') continue;
    const native = await accountBalance(userId, account.id);
    if (account.currencyCode === displayCurrency) totalSavings += native;
    else {
      const converted = await convertMinor(native, account.currencyCode, displayCurrency);
      if (!converted) { excluded++; continue; }
      totalSavings += converted.amountMinor;
      convertedCount++;
      conversionNotes.push({ accountId: account.id, fromCurrency: account.currencyCode, rate: converted.rate, fetchedAt: converted.fetchedAt.toISOString() });
    }
  }

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [monthly] = await db.select({
    deposits: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} > 0 THEN ${accountEntries.amountMinor} ELSE 0 END), 0)`,
    withdrawals: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} < 0 THEN -${accountEntries.amountMinor} ELSE 0 END), 0)`,
  }).from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id)).where(and(
    eq(financialTransactions.userId, userId), eq(accountEntries.currencyCode, displayCurrency),
    gte(financialTransactions.occurredAt, monthStart),
    inArray(financialTransactions.type, ['deposit', 'withdrawal', 'reversal']),
  ));
  const deposits = BigInt(monthly?.deposits ?? '0');
  const withdrawals = BigInt(monthly?.withdrawals ?? '0');

  const goals = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId));
  const activeGoals = goals.filter((goal) => goal.status === 'active').length;
  const completedGoals = goals.filter((goal) => goal.status === 'completed').length;
  let targets = 0n;
  let allocated = 0n;
  for (const goal of goals) {
    if (goal.currencyCode !== displayCurrency || goal.status === 'archived') continue;
    targets += goal.targetAmountMinor;
    allocated += await goalAllocated(userId, goal.id);
  }
  const [count] = await db.select({ count: sql<string>`COUNT(*)` }).from(financialTransactions)
    .where(eq(financialTransactions.userId, userId));
  return {
    displayCurrency,
    totalSavingsMinor: totalSavings.toString(),
    totalSavingsFormatted: format(totalSavings, displayCurrency),
    accountsExcludedByCurrency: excluded,
    conversionPending: excluded > 0,
    convertedAccountCount: convertedCount,
    conversionNotes,
    monthDepositsMinor: deposits.toString(), monthWithdrawalsMinor: withdrawals.toString(),
    monthNetMinor: (deposits - withdrawals).toString(),
    monthDepositsFormatted: format(deposits, displayCurrency),
    monthWithdrawalsFormatted: format(withdrawals, displayCurrency),
    activeGoals, completedGoals, totalGoals: goals.length,
    overallGoalProgressPct: targets > 0n ? Math.min(100, Number((allocated * 100n) / targets)) : 0,
    transactionCount: Number(count?.count ?? 0),
  };
}

export async function getSavingsTrends(userId: string, months = 12): Promise<SavingsTrendPoint[]> {
  const displayCurrency = await getDisplayCurrency(userId);
  const count = Math.min(24, Math.max(1, Math.trunc(months) || 12));
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCMonth(start.getUTCMonth() - (count - 1));

  const rows = await db.select({
    month: sql<string>`TO_CHAR(DATE_TRUNC('month', ${financialTransactions.occurredAt}), 'YYYY-MM')`,
    deposits: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} > 0 THEN ${accountEntries.amountMinor} ELSE 0 END), 0)`,
    withdrawals: sql<string>`COALESCE(SUM(CASE WHEN ${accountEntries.amountMinor} < 0 THEN -${accountEntries.amountMinor} ELSE 0 END), 0)`,
  }).from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id)).where(and(
    eq(financialTransactions.userId, userId), eq(accountEntries.currencyCode, displayCurrency),
    gte(financialTransactions.occurredAt, start),
    inArray(financialTransactions.type, ['deposit', 'withdrawal', 'reversal']),
  )).groupBy(sql`DATE_TRUNC('month', ${financialTransactions.occurredAt})`)
    .orderBy(sql`DATE_TRUNC('month', ${financialTransactions.occurredAt})`);

  const [opening] = await db.select({ total: sql<string>`COALESCE(SUM(${accountEntries.amountMinor}), 0)` })
    .from(accountEntries).innerJoin(financialTransactions, eq(accountEntries.transactionId, financialTransactions.id)).where(and(
      eq(financialTransactions.userId, userId), eq(accountEntries.currencyCode, displayCurrency),
      lt(financialTransactions.occurredAt, start),
    ));
  const byMonth = new Map(rows.map((row) => [row.month, row]));
  const points: SavingsTrendPoint[] = [];
  let cumulative = BigInt(opening?.total ?? '0');
  const cursor = new Date(start);
  for (let i = 0; i < count; i++) {
    const key = monthKey(cursor);
    const row = byMonth.get(key);
    const monthDeposits = BigInt(row?.deposits ?? '0');
    const monthWithdrawals = BigInt(row?.withdrawals ?? '0');
    const net = monthDeposits - monthWithdrawals;
    cumulative += net;
    points.push({ month: key, label: monthLabel(key), depositsMinor: monthDeposits.toString(),
      withdrawalsMinor: monthWithdrawals.toString(), netMinor: net.toString(), cumulativeMinor: cumulative.toString() });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return points;
}

export async function getConsistency(userId: string): Promise<ConsistencyResult> {
  const trends = await getSavingsTrends(userId, 12);
  const active = trends.filter((point) => point.depositsMinor !== '0' || point.withdrawalsMinor !== '0');
  const withDeposit = trends.filter((point) => BigInt(point.depositsMinor) > 0n);
  const best = withDeposit.reduce<SavingsTrendPoint | null>((bestPoint, point) =>
    !bestPoint || BigInt(point.depositsMinor) > BigInt(bestPoint.depositsMinor) ? point : bestPoint, null);
  let currentStreak = 0;
  for (let index = trends.length - 1; index >= 0 && BigInt(trends[index].depositsMinor) > 0n; index--) currentStreak++;
  let longestStreak = 0;
  let run = 0;
  for (const point of trends) {
    if (BigInt(point.depositsMinor) > 0n) { run++; longestStreak = Math.max(longestStreak, run); }
    else run = 0;
  }
  return {
    monthsTracked: active.length, monthsWithDeposit: withDeposit.length,
    consistencyPct: active.length ? Math.round((withDeposit.length / active.length) * 100) : 0,
    bestMonth: best ? { month: best.month, depositsMinor: best.depositsMinor } : null,
    currentStreakMonths: currentStreak, longestStreakMonths: longestStreak,
  };
}

export async function getGoalPerformance(userId: string): Promise<GoalPerformanceRow[]> {
  const goals = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId)).orderBy(desc(savingsGoals.createdAt));
  const results: GoalPerformanceRow[] = [];
  for (const goal of goals) {
    const allocated = await goalAllocated(userId, goal.id);
    const progressPct = goal.targetAmountMinor > 0n ? Math.min(100, Number((allocated * 100n) / goal.targetAmountMinor)) : 0;
    let monthlyPaceNeededMinor: string | null = null;
    if (goal.targetDate && goal.status === 'active') {
      const remaining = goal.targetAmountMinor - allocated;
      const monthsLeft = Math.max(1, Math.ceil((new Date(goal.targetDate).getTime() - Date.now()) / (30 * 86400000)));
      monthlyPaceNeededMinor = (remaining > 0n ? (remaining + BigInt(monthsLeft) - 1n) / BigInt(monthsLeft) : 0n).toString();
    }
    results.push({ id: goal.id, name: goal.name, currencyCode: goal.currencyCode,
      targetAmountMinor: goal.targetAmountMinor.toString(), allocatedMinor: allocated.toString(),
      progressPct, status: goal.status, targetDate: goal.targetDate ?? null, monthlyPaceNeededMinor });
  }
  return results;
}

export async function getAccountBalances(userId: string): Promise<AccountBalanceRow[]> {
  const accounts = await db.select().from(savingsAccounts).where(eq(savingsAccounts.userId, userId));
  return Promise.all(accounts.map(async (account) => {
    const balance = await accountBalance(userId, account.id);
    return { id: account.id, name: account.name, currencyCode: account.currencyCode,
      accountType: account.accountType, balanceMinor: balance.toString(), formatted: format(balance, account.currencyCode), status: account.status };
  }));
}

export async function getRecentActivity(userId: string, limit = 10) {
  const txns = await db.select().from(financialTransactions).where(eq(financialTransactions.userId, userId))
    .orderBy(desc(financialTransactions.occurredAt)).limit(Math.min(50, Math.max(1, Math.trunc(limit) || 10)));
  if (!txns.length) return [];
  const entries = await db.select({ transactionId: accountEntries.transactionId, accountId: accountEntries.accountId,
    amountMinor: accountEntries.amountMinor, currencyCode: accountEntries.currencyCode, accountName: savingsAccounts.name })
    .from(accountEntries).innerJoin(savingsAccounts, and(eq(accountEntries.accountId, savingsAccounts.id), eq(savingsAccounts.userId, userId)))
    .where(inArray(accountEntries.transactionId, txns.map((transaction) => transaction.id)));
  const byTransaction = new Map<string, typeof entries>();
  for (const entry of entries) byTransaction.set(entry.transactionId, [...(byTransaction.get(entry.transactionId) ?? []), entry]);
  return txns.map((transaction) => ({ id: transaction.id, type: transaction.type, status: transaction.status,
    description: transaction.description, occurredAt: transaction.occurredAt,
    entries: (byTransaction.get(transaction.id) ?? []).map((entry) => ({ accountId: entry.accountId,
      accountName: entry.accountName, amountMinor: entry.amountMinor.toString(), currencyCode: entry.currencyCode,
      formatted: format(entry.amountMinor, entry.currencyCode) })) }));
}
