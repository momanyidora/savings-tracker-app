import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../../../../database/src/db';
import { currencies, financialTransactions, goalAllocations, savingsGoals } from '../../../../../database/src/schema';
import { formatMoney, toMinor } from '../../../../../packages/shared/src/money';

export class GoalError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}
async function owned(userId: string, id: string) {
  const [goal] = await db.select().from(savingsGoals).where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));
  if (!goal) throw new GoalError('GOAL_NOT_FOUND', 'Goal not found', 404);
  return goal;
}
async function allocated(userId: string, id: string): Promise<bigint> {
  const [row] = await db.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` })
    .from(goalAllocations).innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
    .where(and(eq(goalAllocations.goalId, id), eq(financialTransactions.userId, userId)));
  return BigInt(row?.total ?? '0');
}
function mapGoal(goal: typeof savingsGoals.$inferSelect, amount: bigint) {
  return { id: goal.id, name: goal.name, description: goal.description, targetAmountMinor: goal.targetAmountMinor.toString(),
    allocatedMinor: amount.toString(), currencyCode: goal.currencyCode, targetDate: goal.targetDate, category: goal.category,
    priority: goal.priority as 'low' | 'medium' | 'high', status: goal.status, progressPct: goal.targetAmountMinor > 0n
      ? Math.min(100, Math.max(0, Number(amount * 100n / goal.targetAmountMinor))) : 0,
    formatted: { allocated: formatMoney(amount, goal.currencyCode), target: formatMoney(goal.targetAmountMinor, goal.currencyCode) }, createdAt: goal.createdAt };
}
export async function listGoals(userId: string, status?: string) {
  const rows = await db.select().from(savingsGoals).where(status
    ? and(eq(savingsGoals.userId, userId), eq(savingsGoals.status, status as any)) : eq(savingsGoals.userId, userId))
    .orderBy(desc(savingsGoals.createdAt));
  return Promise.all(rows.map(async (goal) => mapGoal(goal, await allocated(userId, goal.id))));
}
export async function getGoal(userId: string, id: string) {
  const goal = await owned(userId, id);
  const [amount, rows] = await Promise.all([
    allocated(userId, id),
    db.select({ allocationId: goalAllocations.id, transactionId: goalAllocations.transactionId, amountMinor: goalAllocations.amountMinor,
      createdAt: goalAllocations.createdAt, type: financialTransactions.type, description: financialTransactions.description,
      occurredAt: financialTransactions.occurredAt, status: financialTransactions.status })
      .from(goalAllocations).innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
      .where(and(eq(goalAllocations.goalId, id), eq(financialTransactions.userId, userId)))
      .orderBy(desc(goalAllocations.createdAt)),
  ]);
  return { goal: mapGoal(goal, amount), history: rows.map((row) => ({ allocationId: row.allocationId, transactionId: row.transactionId,
    type: row.type, description: row.description, occurredAt: row.occurredAt, status: row.status,
    amountMinor: row.amountMinor.toString(), formatted: formatMoney(row.amountMinor, goal.currencyCode) })) };
}
export async function createGoal(userId: string, input: { name: string; description?: string; targetAmount: string; currencyCode: string;
  targetDate?: string; category?: string; priority: string }) {
  const [currency] = await db.select().from(currencies).where(eq(currencies.code, input.currencyCode));
  if (!currency) throw new GoalError('UNKNOWN_CURRENCY', 'Unsupported currency', 400);
  let target: bigint;
  try { target = toMinor(input.targetAmount, input.currencyCode); }
  catch { throw new GoalError('INVALID_AMOUNT', 'Target amount has too many decimal places', 400); }
  if (target <= 0n) throw new GoalError('TARGET_NOT_POSITIVE', 'Target amount must be greater than zero', 400);
  const [goal] = await db.insert(savingsGoals).values({ userId, name: input.name, description: input.description ?? null,
    targetAmountMinor: target, currencyCode: input.currencyCode, targetDate: input.targetDate ?? null,
    category: input.category ?? null, priority: input.priority, status: 'active' }).returning();
  return mapGoal(goal, 0n);
}
export async function updateGoal(userId: string, id: string, input: { name?: string; description?: string | null; targetAmount?: string;
  targetDate?: string | null; category?: string | null; priority?: string; status?: string }) {
  const goal = await owned(userId, id);
  const updates: Partial<typeof savingsGoals.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.description !== undefined) updates.description = input.description;
  if (input.targetDate !== undefined) updates.targetDate = input.targetDate;
  if (input.category !== undefined) updates.category = input.category;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.targetAmount !== undefined) {
    let target: bigint;
    try { target = toMinor(input.targetAmount, goal.currencyCode); }
    catch { throw new GoalError('INVALID_AMOUNT', 'Target amount has too many decimal places', 400); }
    if (target <= 0n) throw new GoalError('TARGET_NOT_POSITIVE', 'Target must be greater than zero', 400);
    updates.targetAmountMinor = target;
  }
  if (input.status !== undefined) {
    const amount = await allocated(userId, id);
    if (input.status === 'completed' && amount < (updates.targetAmountMinor ?? goal.targetAmountMinor))
      throw new GoalError('NOT_FULLY_FUNDED', 'Cannot complete a goal that is not fully funded yet', 422);
    if (input.status === 'archived' && amount > 0n)
      throw new GoalError('HAS_ALLOCATIONS', 'Remove allocations before archiving this goal', 422);
    updates.status = input.status as typeof goal.status;
  }
  updates.updatedAt = new Date();
  await db.update(savingsGoals).set(updates).where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));
  return (await getGoal(userId, id)).goal;
}
export async function deleteGoal(userId: string, id: string) {
  await owned(userId, id);
  if (await allocated(userId, id) > 0n) throw new GoalError('HAS_ALLOCATIONS', 'Goal has allocated funds — unallocate them first or archive the goal.', 422);
  await db.delete(savingsGoals).where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));
}
