import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../../../../database/src/db';
import { financialTransactions, goalAllocations, notifications, reminders, savingsGoals } from '../../../../database/src/schema';

export async function createNotification(input: { userId: string; type: 'goal_deadline' | 'milestone' | 'streak' | 'reminder' | 'system'; title: string; message: string }) {
  const [row] = await db.insert(notifications).values(input).returning();
  return row;
}
export async function listNotifications(userId: string, limit = 20) {
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(Math.min(50, Math.max(1, limit)));
}
export async function unreadCount(userId: string) {
  const [row] = await db.select({ count: sql<string>`COUNT(*)` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(row?.count ?? 0);
}
export async function markRead(userId: string, id: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt)));
}
export async function markAllRead(userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}
export async function checkMilestones(userId: string, goalId: string) {
  const [goal] = await db.select().from(savingsGoals).where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.userId, userId)));
  if (!goal || goal.targetAmountMinor <= 0n) return;
  const [row] = await db.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` })
    .from(goalAllocations).innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
    .where(and(eq(goalAllocations.goalId, goalId), eq(financialTransactions.userId, userId)));
  const pct = Number(BigInt(row?.total ?? '0') * 100n / goal.targetAmountMinor);
  for (const threshold of [25, 50, 75, 100]) {
    if (pct < threshold) continue;
    const title = `Goal ${threshold}% reached: ${goal.name}`;
    const [existing] = await db.select({ id: notifications.id }).from(notifications).where(and(
      eq(notifications.userId, userId), eq(notifications.type, 'milestone'), eq(notifications.title, title),
    )).limit(1);
    if (!existing) await createNotification({ userId, type: 'milestone', title,
      message: threshold === 100 ? `You’ve fully funded “${goal.name}”!` : `You’ve saved ${threshold}% of “${goal.name}”. Keep going!` });
  }
}
export async function runDeadlineSweep() {
  const goals = await db.select().from(savingsGoals).where(sql`${savingsGoals.status} = 'active' AND ${savingsGoals.targetDate} IS NOT NULL AND ${savingsGoals.targetDate} BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'`);
  for (const goal of goals) {
    const [row] = await db.select({ total: sql<string>`COALESCE(SUM(${goalAllocations.amountMinor}), 0)` }).from(goalAllocations)
      .innerJoin(financialTransactions, eq(goalAllocations.transactionId, financialTransactions.id))
      .where(and(eq(goalAllocations.goalId, goal.id), eq(financialTransactions.userId, goal.userId)));
    if (BigInt(row?.total ?? '0') >= goal.targetAmountMinor) continue;
    const title = `Deadline soon: ${goal.name}`;
    const [existing] = await db.select({ id: notifications.id }).from(notifications).where(and(
      eq(notifications.userId, goal.userId), eq(notifications.type, 'goal_deadline'), eq(notifications.title, title),
      sql`${notifications.createdAt} >= NOW() - INTERVAL '24 hours'`,
    )).limit(1);
    if (!existing) await createNotification({ userId: goal.userId, type: 'goal_deadline', title, message: `“${goal.name}” is due soon and is not fully funded.` });
  }
}
export async function runReminderSweep() {
  const now = new Date();
  const due = await db.select().from(reminders).where(and(eq(reminders.enabled, true), eq(reminders.hourOfDay, now.getUTCHours())));
  for (const reminder of due) {
    if (reminder.frequency === 'weekly' && reminder.dayOfWeek !== now.getUTCDay()) continue;
    if (reminder.frequency === 'monthly' && reminder.dayOfMonth !== now.getUTCDate()) continue;
    if (reminder.lastTriggeredAt && now.getTime() - reminder.lastTriggeredAt.getTime() < 20 * 3600000) continue;
    await createNotification({ userId: reminder.userId, type: 'reminder', title: 'Time to save', message: 'A small deposit today keeps your savings plan moving.' });
    await db.update(reminders).set({ lastTriggeredAt: now }).where(eq(reminders.id, reminder.id));
  }
}
