import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import {
  getAccountBalances, getConsistency, getGoalPerformance, getOverview,
  getRecentActivity, getSavingsTrends,
} from '../services/analytics.service';

type AuthRequest = Request & { user: { id: string } };
const router = Router();
router.use(requireAuth);

function asyncRoute(handler: (req: AuthRequest, res: Response) => Promise<unknown>) {
  return (req: Request, res: Response) => handler(req as AuthRequest, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'INTERNAL_ERROR' });
  });
}

router.get('/overview', asyncRoute(async (req, res) => res.json(await getOverview(req.user.id))));
router.get('/savings-trends', asyncRoute(async (req, res) => {
  const raw = req.query.months;
  const parsed = raw === undefined ? 12 : Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 24) {
    return res.status(400).json({ error: 'INVALID_MONTHS', message: 'months must be an integer from 1 to 24' });
  }
  return res.json({ points: await getSavingsTrends(req.user.id, parsed) });
}));
router.get('/consistency', asyncRoute(async (req, res) => res.json(await getConsistency(req.user.id))));
router.get('/goals', asyncRoute(async (req, res) => res.json({ goals: await getGoalPerformance(req.user.id) })));
router.get('/accounts', asyncRoute(async (req, res) => res.json({ accounts: await getAccountBalances(req.user.id) })));
router.get('/activity', asyncRoute(async (req, res) => {
  const raw = req.query.limit;
  const parsed = raw === undefined ? 10 : Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
    return res.status(400).json({ error: 'INVALID_LIMIT', message: 'limit must be an integer from 1 to 50' });
  }
  return res.json({ activity: await getRecentActivity(req.user.id, parsed) });
}));

export default router;
