import { beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { db } from '../../../../../database/src/db';
import { users, savingsAccounts, savingsGoals } from '../../../../../database/src/schema';
import {
  allocateToGoal, getAccountBalanceMinor, getGoalAllocatedMinor, recordDeposit,
  recordTransfer, recordWithdrawal, reverseTransaction,
} from '../ledger.service';

const userId = randomUUID();
let accountA: string;
let accountB: string;
let goalId: string;

async function accountBalance(userId: string, accountId: string) {
  return db.transaction((tx) => getAccountBalanceMinor(tx, userId, accountId));
}

async function goalAllocated(userId: string, goalId: string) {
  return db.transaction((tx) => getGoalAllocatedMinor(tx, userId, goalId));
}

beforeEach(async () => {
  await db.insert(users).values({ id: userId, email: `test-${userId}@test.local`, passwordHash: 'test' }).onConflictDoNothing();
  const accounts = await db.insert(savingsAccounts).values([
    { userId, name: 'A', currencyCode: 'USD', accountType: 'cash' },
    { userId, name: 'B', currencyCode: 'USD', accountType: 'cash' },
  ]).returning();
  accountA = accounts[0].id;
  accountB = accounts[1].id;
  const [goal] = await db.insert(savingsGoals).values({
    userId, name: 'Vacation', targetAmountMinor: 100000n, currencyCode: 'USD',
  }).returning();
  goalId = goal.id;
});

describe('deposits', () => {
  it('increases account balance in minor units', async () => {
    await recordDeposit({ userId, accountId: accountA, amount: '100.00' });
    expect(await accountBalance(userId, accountA)).toBe(10000n);
  });
  it('replays a request with the same idempotency key', async () => {
    const idempotencyKey = randomUUID();
    await recordDeposit({ userId, accountId: accountA, amount: '50.00', idempotencyKey });
    const result = await recordDeposit({ userId, accountId: accountA, amount: '50.00', idempotencyKey });
    expect(result.replayed).toBe(true);
    expect(await accountBalance(userId, accountA)).toBe(5000n);
  });
  it('allocates a deposit to a matching goal', async () => {
    await recordDeposit({ userId, accountId: accountA, amount: '200.00', goalId });
    expect(await goalAllocated(userId, goalId)).toBe(20000n);
  });
});

describe('withdrawals and transfers', () => {
  it('rejects an overdraft', async () => {
    await recordDeposit({ userId, accountId: accountA, amount: '10.00' });
    await expect(recordWithdrawal({ userId, accountId: accountA, amount: '20.00' })).rejects.toThrow(/Insufficient/);
  });
  it('decreases account and goal allocation together', async () => {
    await recordDeposit({ userId, accountId: accountA, amount: '100.00', goalId });
    await recordWithdrawal({ userId, accountId: accountA, amount: '40.00', goalId });
    expect(await accountBalance(userId, accountA)).toBe(6000n);
    expect(await goalAllocated(userId, goalId)).toBe(6000n);
  });
  it('transfers with balanced entries', async () => {
    await recordDeposit({ userId, accountId: accountA, amount: '100.00' });
    await recordTransfer({ userId, fromAccountId: accountA, toAccountId: accountB, amount: '30.00' });
    expect(await accountBalance(userId, accountA)).toBe(7000n);
    expect(await accountBalance(userId, accountB)).toBe(3000n);
  });
});

describe('reversals and allocations', () => {
  it('reverses account and goal entries', async () => {
    const { transaction } = await recordDeposit({ userId, accountId: accountA, amount: '100.00', goalId });
    await reverseTransaction({ userId, transactionId: transaction.id });
    expect(await accountBalance(userId, accountA)).toBe(0n);
    expect(await goalAllocated(userId, goalId)).toBe(0n);
  });
  it('rejects a second reversal', async () => {
    const { transaction } = await recordDeposit({ userId, accountId: accountA, amount: '100.00' });
    await reverseTransaction({ userId, transactionId: transaction.id });
    await expect(reverseTransaction({ userId, transactionId: transaction.id })).rejects.toThrow(/already reversed/);
  });
  it('does not reverse a deposit if that would overdraw the account', async () => {
    const { transaction } = await recordDeposit({ userId, accountId: accountA, amount: '100.00' });
    await recordWithdrawal({ userId, accountId: accountA, amount: '80.00' });
    await expect(reverseTransaction({ userId, transactionId: transaction.id })).rejects.toThrow(/Insufficient/);
  });
  it('does not allocate more than the deposit', async () => {
    const { transaction } = await recordDeposit({ userId, accountId: accountA, amount: '50.00' });
    await expect(allocateToGoal({ userId, goalId, transactionId: transaction.id, amount: '60.00' })).rejects.toThrow(/exceed deposit/);
  });
});
