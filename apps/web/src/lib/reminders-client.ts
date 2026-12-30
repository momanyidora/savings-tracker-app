import { apiFetch } from './api';

export interface Reminder {
  id: string; userId: string; goalId: string | null; frequency: 'daily' | 'weekly' | 'monthly';
  hourOfDay: number; dayOfWeek: number | null; dayOfMonth: number | null; enabled: boolean;
  lastTriggeredAt: string | null; createdAt: string;
}
export interface ReminderInput {
  goalId?: string | null; frequency: 'daily' | 'weekly' | 'monthly'; hourOfDay: number;
  dayOfWeek?: number | null; dayOfMonth?: number | null; enabled?: boolean;
}
export async function listReminders() { return (await apiFetch<{ reminders: Reminder[] }>('/reminders')).reminders; }
export async function createReminder(input: ReminderInput) { return (await apiFetch<{ reminder: Reminder }>('/reminders', { method: 'POST', body: JSON.stringify(input) })).reminder; }
export async function updateReminder(id: string, input: Partial<ReminderInput>) { return (await apiFetch<{ reminder: Reminder }>(`/reminders/${id}`, { method: 'PATCH', body: JSON.stringify(input) })).reminder; }
export async function deleteReminder(id: string) { await apiFetch<{ ok: boolean }>(`/reminders/${id}`, { method: 'DELETE' }); }
