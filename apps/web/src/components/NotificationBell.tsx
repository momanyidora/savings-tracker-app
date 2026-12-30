'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { apiFetch } from '@/lib/api';
interface NotificationItem { id: string; type: string; title: string; message: string; readAt: string | null; createdAt: string; }

export function NotificationBell() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  async function load() {
    try { const result = await apiFetch<{ notifications: NotificationItem[]; unread: number }>('/notifications'); setItems(result.notifications); setUnread(result.unread); }
    catch { /* Notifications should not block the rest of the app. */ }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (!open) return; const timer = window.setInterval(() => void load(), 30000); return () => window.clearInterval(timer); }, [open]);
  async function markAll() { await apiFetch('/notifications/read-all', { method: 'POST', body: '{}' }); await load(); }
  async function markOne(id: string) { await apiFetch(`/notifications/${id}/read`, { method: 'POST', body: '{}' }); await load(); }
  return <div className="relative">
    <button type="button" onClick={() => setOpen((value) => !value)} className="relative rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:bg-slate-800" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
      <Bell size={18}/>{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">{unread > 9 ? '9+' : unread}</span>}
    </button>
    {open && <><button type="button" aria-label="Close notifications" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)}/><section className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg"><header className="flex items-center justify-between border-b px-4 py-3"><span className="text-sm font-medium">Notifications</span>{unread > 0 && <button onClick={() => void markAll()} className="text-xs text-blue-600">Mark all read</button>}</header><div className="max-h-80 overflow-auto">{items.length === 0 ? <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">No notifications yet.</p> : items.map((item) => <button key={item.id} onClick={() => void markOne(item.id)} className={`w-full border-b px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${!item.readAt ? 'bg-blue-50/40' : ''}`}><p className="text-sm font-medium">{item.title}</p><p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{item.message}</p><p className="mt-1 text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></button>)}</div></section></>}
  </div>;
}
