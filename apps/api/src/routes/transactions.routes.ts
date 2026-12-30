import { Router, type Response } from 'express';
import { ZodError } from 'zod';
import { depositSchema, withdrawalSchema, transferSchema, allocationSchema, listTransactionsSchema } from '../../../../packages/shared/src/schemas/transactions';
import { requireAuth } from '../middleware/requireAuth';
import { idempotency } from '../middleware/idempotency';
import {
  recordDeposit, recordWithdrawal, recordTransfer, reverseTransaction,
  allocateToGoal, listTransactions, getDashboardSummary,
} from '../services/ledger.service';
import { LedgerError } from '../services/ledger.errors';
import { transactionLimiter } from '../middleware/rateLimit';

const router = Router();

function handleError(res: Response, error: unknown) {
  if (error instanceof LedgerError) return res.status(error.status).json({ error: error.code, message: error.message });
  if (error instanceof ZodError) return res.status(400).json({ error: 'VALIDATION_ERROR', issues: error.issues });
  console.error(error);
  return res.status(500).json({ error: 'INTERNAL_ERROR' });
}

router.use(requireAuth);

router.post('/deposits', transactionLimiter, idempotency, async (req, res) => {
  try {
    const input = depositSchema.parse(req.body);
    const result = await recordDeposit({
      userId: req.user!.id,
      ...input,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : undefined,
      idempotencyKey: req.idempotencyKey,
    });
    return res.status(result.replayed ? 200 : 201).json(result);
  } catch (error) { return handleError(res, error); }
});

router.post('/withdrawals', transactionLimiter, idempotency, async (req, res) => {
  try {
    const input = withdrawalSchema.parse(req.body);
    const result = await recordWithdrawal({
      userId: req.user!.id,
      ...input,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : undefined,
      idempotencyKey: req.idempotencyKey,
    });
    return res.status(result.replayed ? 200 : 201).json(result);
  } catch (error) { return handleError(res, error); }
});

router.post('/transfers', transactionLimiter, idempotency, async (req, res) => {
  try {
    const input = transferSchema.parse(req.body);
    const result = await recordTransfer({
      userId: req.user!.id,
      ...input,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : undefined,
      idempotencyKey: req.idempotencyKey,
    });
    return res.status(result.replayed ? 200 : 201).json(result);
  } catch (error) { return handleError(res, error); }
});

router.post('/:id/reverse', transactionLimiter, idempotency, async (req, res) => {
  try {
    const result = await reverseTransaction({ userId: req.user!.id, transactionId: req.params.id, idempotencyKey: req.idempotencyKey });
    return res.status(result.replayed ? 200 : 201).json(result);
  } catch (error) { return handleError(res, error); }
});

router.post('/allocations', transactionLimiter, idempotency, async (req, res) => {
  try {
    const result = await allocateToGoal({ userId: req.user!.id, ...allocationSchema.parse(req.body) });
    return res.status(201).json(result);
  } catch (error) { return handleError(res, error); }
});

router.get('/', async (req, res) => {
  try {
    const filters = listTransactionsSchema.parse(req.query);
    return res.json({ transactions: await listTransactions(req.user!.id, filters) });
  } catch (error) { return handleError(res, error); }
});

router.get('/summary', async (req, res) => {
  try {
    return res.json(await getDashboardSummary(req.user!.id, req.user!.displayCurrency));
  } catch (error) { return handleError(res, error); }
});

export default router;
