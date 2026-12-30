import { Router, type Response } from 'express';
import { ZodError } from 'zod';
import { requireAuth } from '../../middleware/requireAuth';
import { createGoalSchema, updateGoalSchema } from './goals.schemas';
import { createGoal, deleteGoal, getGoal, GoalError, listGoals, updateGoal } from './goals.service';
const router = Router();
router.use(requireAuth);
function fail(res: Response, error: unknown) {
  if (error instanceof GoalError) return res.status(error.status).json({ error: error.code, message: error.message });
  if (error instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', issues: error.issues });
  console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' });
}
router.get('/', async (req, res) => { try { res.json({ goals: await listGoals((req as any).user.id, typeof req.query.status === 'string' ? req.query.status : undefined) }); } catch (e) { fail(res, e); } });
router.post('/', async (req, res) => { try { const goal = await createGoal((req as any).user.id, createGoalSchema.parse(req.body)); res.status(201).json({ goal }); } catch (e) { fail(res, e); } });
router.get('/:id', async (req, res) => { try { res.json(await getGoal((req as any).user.id, req.params.id)); } catch (e) { fail(res, e); } });
router.patch('/:id', async (req, res) => { try { const goal = await updateGoal((req as any).user.id, req.params.id, updateGoalSchema.parse(req.body)); res.json({ goal }); } catch (e) { fail(res, e); } });
router.delete('/:id', async (req, res) => { try { await deleteGoal((req as any).user.id, req.params.id); res.json({ ok: true }); } catch (e) { fail(res, e); } });
export default router;
