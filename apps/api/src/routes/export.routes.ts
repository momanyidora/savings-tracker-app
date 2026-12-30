import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { listTransactions } from '../services/ledger.service';
const router = Router();
router.use(requireAuth);
function csvCell(value: unknown) {
  if (value === null || value === undefined) return '';
  let result = String(value);
  if (/^[=+\-@\t\r]/.test(result)) result = `'${result}`;
  return /[",\n\r]/.test(result) ? `"${result.replace(/"/g, '""')}"` : result;
}
router.get('/transactions.csv', async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const query = (key: string) => typeof req.query[key] === 'string' ? req.query[key] as string : undefined;
    const transactions = await listTransactions(userId, { accountId: query('accountId'), goalId: query('goalId'), type: query('type'),
      from: query('from'), to: query('to'), page: 1, pageSize: 10000 });
    const lines = [['Transaction ID','Date','Type','Status','Description','Account','Currency','Amount (minor)','Formatted'].join(',')];
    for (const transaction of transactions) for (const entry of transaction.entries) {
      lines.push([transaction.id, transaction.occurredAt.toISOString(), transaction.type, transaction.status, transaction.description,
        entry.accountName, entry.currencyCode, entry.amountMinor, entry.formatted].map(csvCell).join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="savemate-transactions-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(`\uFEFF${lines.join('\r\n')}`);
  } catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
export default router;
