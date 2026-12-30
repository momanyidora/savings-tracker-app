import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { listNotifications, markAllRead, markRead, unreadCount } from '../services/notifications.service';
const router = Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
  try { const userId = (req as any).user.id; const [items, unread] = await Promise.all([listNotifications(userId, 30), unreadCount(userId)]); return res.json({ notifications: items, unread }); }
  catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
router.post('/read-all', async (req, res) => {
  try { await markAllRead((req as any).user.id); return res.json({ ok: true }); }
  catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
router.post('/:id/read', async (req, res) => {
  try { await markRead((req as any).user.id, req.params.id); return res.json({ ok: true }); }
  catch (error) { console.error(error); return res.status(500).json({ error: 'INTERNAL_ERROR' }); }
});
export default router;
