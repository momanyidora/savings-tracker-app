import { Router } from 'express';
import { runDeadlineSweep, runReminderSweep } from '../services/notifications.service';
import { upsertRate } from '../services/fx.service';
import { z } from 'zod';
const router = Router();
router.use((req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(503).json({ error: 'CRON_NOT_CONFIGURED' });
  if (req.header('X-Cron-Secret') !== secret) return res.status(401).json({ error: 'UNAUTHORIZED' });
  next();
});
router.post('/deadline-sweep', async (_req, res) => { try { await runDeadlineSweep(); return res.json({ ok: true }); } catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); } });
router.post('/reminder-sweep', async (_req, res) => { try { await runReminderSweep(); return res.json({ ok: true }); } catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); } });
router.post('/fx-rate', async (req, res) => {
  const schema = z.object({ baseCurrency: z.string().length(3).transform((value) => value.toUpperCase()), quoteCurrency: z.string().length(3).transform((value) => value.toUpperCase()), rate: z.string().regex(/^\d+(\.\d{1,8})?$/), source: z.string().max(40).optional() }).refine((value) => Number(value.rate) > 0, 'Rate must be positive');
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'VALIDATION', issues: parsed.error.issues });
  try { const rate = await upsertRate(parsed.data); return res.status(201).json({ rate }); }
  catch (error) { const message = error instanceof Error ? error.message : ''; if (message === 'UNKNOWN_CURRENCY' || message === 'SAME_CURRENCY') return res.status(400).json({ error: message }); console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
export default router;
