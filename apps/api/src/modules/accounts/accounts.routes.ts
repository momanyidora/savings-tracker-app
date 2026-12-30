import { Router, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { requireAuth } from '../../middleware/requireAuth';
import { createAccountSchema, updateAccountSchema } from './accounts.schemas';
import { AccountError, createAccount, deleteAccount, getAccount, listAccounts, updateAccount } from './accounts.service';

const router = Router();
router.use(requireAuth);
function fail(res: Response, error: unknown) {
  if (error instanceof AccountError) return res.status(error.status).json({ error: error.code, message: error.message });
  if (error instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', issues: error.issues });
  console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' });
}
router.get('/', async (req, res) => { try { res.json({ accounts: await listAccounts((req as any).user.id) }); } catch (e) { fail(res, e); } });
router.post('/', async (req, res) => { try { const account = await createAccount((req as any).user.id, createAccountSchema.parse(req.body)); res.status(201).json({ account }); } catch (e) { fail(res, e); } });
router.get('/:id', async (req, res) => { try { res.json(await getAccount((req as any).user.id, req.params.id)); } catch (e) { fail(res, e); } });
router.patch('/:id', async (req, res) => { try { const account = await updateAccount((req as any).user.id, req.params.id, updateAccountSchema.parse(req.body)); res.json({ account }); } catch (e) { fail(res, e); } });
router.delete('/:id', async (req, res) => { try { await deleteAccount((req as any).user.id, req.params.id); res.json({ ok: true }); } catch (e) { fail(res, e); } });
export default router;
