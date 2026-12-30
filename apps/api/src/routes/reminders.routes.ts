import { Router, type Response } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { ZodError, z } from 'zod';
import { db } from '../../../../database/src/db';
import { reminders, savingsGoals } from '../../../../database/src/schema';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
router.use(requireAuth);

const reminderFields = z.object({
  goalId: z.string().uuid().nullable().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  hourOfDay: z.coerce.number().int().min(0).max(23).default(9),
  dayOfWeek: z.coerce.number().int().min(0).max(6).nullable().optional(),
  dayOfMonth: z.coerce.number().int().min(1).max(31).nullable().optional(),
  enabled: z.boolean().default(true),
});
const scheduleSchema = reminderFields.superRefine((value, ctx) => {
  if (value.frequency === 'weekly' && value.dayOfWeek == null) ctx.addIssue({ code: 'custom', path: ['dayOfWeek'], message: 'Choose a weekday for weekly reminders.' });
  if (value.frequency === 'monthly' && value.dayOfMonth == null) ctx.addIssue({ code: 'custom', path: ['dayOfMonth'], message: 'Choose a day for monthly reminders.' });
});
const patchSchema = reminderFields.partial();

function error(res: Response, reason: unknown) {
  if (reason instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', issues: reason.issues });
  console.error(reason);
  return res.status(500).json({ error: 'INTERNAL_ERROR' });
}
async function ownsGoal(userId: string, goalId: string) {
  const [goal] = await db.select({ id: savingsGoals.id }).from(savingsGoals).where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.userId, userId)));
  return Boolean(goal);
}

router.get('/', async (req, res) => {
  try { const userId = req.user!.id; return res.json({ reminders: await db.select().from(reminders).where(eq(reminders.userId, userId)).orderBy(desc(reminders.createdAt)) }); }
  catch (reason) { return error(res, reason); }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user!.id;
    const input = scheduleSchema.parse(req.body);
    if (input.goalId && !(await ownsGoal(userId, input.goalId))) return res.status(404).json({ error: 'GOAL_NOT_FOUND' });
    const [reminder] = await db.insert(reminders).values({ userId, goalId: input.goalId ?? null, frequency: input.frequency,
      hourOfDay: input.hourOfDay, dayOfWeek: input.frequency === 'weekly' ? input.dayOfWeek ?? 1 : null,
      dayOfMonth: input.frequency === 'monthly' ? input.dayOfMonth ?? 1 : null, enabled: input.enabled }).returning();
    return res.status(201).json({ reminder });
  } catch (reason) { return error(res, reason); }
});

router.patch('/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const input = patchSchema.parse(req.body);
    const [existing] = await db.select().from(reminders).where(and(eq(reminders.id, req.params.id), eq(reminders.userId, userId)));
    if (!existing) return res.status(404).json({ error: 'REMINDER_NOT_FOUND' });
    if (input.goalId && !(await ownsGoal(userId, input.goalId))) return res.status(404).json({ error: 'GOAL_NOT_FOUND' });
    const frequency = input.frequency ?? existing.frequency;
    const dayOfWeek = input.dayOfWeek !== undefined ? input.dayOfWeek : existing.dayOfWeek;
    const dayOfMonth = input.dayOfMonth !== undefined ? input.dayOfMonth : existing.dayOfMonth;
    if (frequency === 'weekly' && dayOfWeek == null) return res.status(400).json({ error: 'VALIDATION', message: 'Choose a weekday for weekly reminders.' });
    if (frequency === 'monthly' && dayOfMonth == null) return res.status(400).json({ error: 'VALIDATION', message: 'Choose a day for monthly reminders.' });
    const updates: Partial<typeof reminders.$inferInsert> = { ...input, frequency,
      dayOfWeek: frequency === 'weekly' ? dayOfWeek : null,
      dayOfMonth: frequency === 'monthly' ? dayOfMonth : null };
    if (input.goalId === undefined) delete updates.goalId;
    if (input.hourOfDay === undefined) delete updates.hourOfDay;
    if (input.enabled === undefined) delete updates.enabled;
    const [reminder] = await db.update(reminders).set(updates).where(eq(reminders.id, existing.id)).returning();
    return res.json({ reminder });
  } catch (reason) { return error(res, reason); }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const [deleted] = await db.delete(reminders).where(and(eq(reminders.id, req.params.id), eq(reminders.userId, userId))).returning({ id: reminders.id });
    return deleted ? res.json({ ok: true }) : res.status(404).json({ error: 'REMINDER_NOT_FOUND' });
  } catch (reason) { return error(res, reason); }
});

export default router;
