import { Router } from 'express';
import { z, ZodError } from 'zod';
import { requireAuth } from '../middleware/requireAuth';
import { convertMinor, listLatestRates } from '../services/fx.service';

const router = Router();
router.use(requireAuth);
const convertSchema = z.object({ amountMinor: z.string().regex(/^-?\d+$/), from: z.string().length(3).transform((value) => value.toUpperCase()), to: z.string().length(3).transform((value) => value.toUpperCase()) });
router.get('/rates', async (req, res) => {
  const base = typeof req.query.base === 'string' ? req.query.base.toUpperCase() : 'USD';
  if (!/^[A-Z]{3}$/.test(base)) return res.status(400).json({ error: 'VALIDATION' });
  try { return res.json({ base, rates: await listLatestRates(base) }); }
  catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
router.post('/convert', async (req, res) => {
  try {
    const input = convertSchema.parse(req.body);
    const result = await convertMinor(BigInt(input.amountMinor), input.from, input.to);
    if (!result) return res.status(404).json({ error: 'NO_RATE', message: `No stored rate for ${input.from}→${input.to}` });
    return res.json({ from: input.from, to: input.to, amountMinor: result.amountMinor.toString(), rate: result.rate, fetchedAt: result.fetchedAt, source: result.source });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', issues: error.issues });
    console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' });
  }
});
export default router;
