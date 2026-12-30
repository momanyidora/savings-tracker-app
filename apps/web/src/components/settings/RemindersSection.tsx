'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Bell, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { listGoalsApi, type Goal } from '@/lib/goals-client';
import { createReminder, deleteReminder, listReminders, updateReminder, type Reminder, type ReminderInput } from '@/lib/reminders-client';

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hourLabel = (hour: number) => `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'} UTC`;
type Frequency = Reminder['frequency'];

export function RemindersSection() {
  const [rows, setRows] = useState<Reminder[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [hour, setHour] = useState(9);
  const [weekday, setWeekday] = useState(1);
  const [monthday, setMonthday] = useState(1);
  const [goalId, setGoalId] = useState('');

  async function load() {
    setError('');
    try { const [reminders, goalRows] = await Promise.all([listReminders(), listGoalsApi()]); setRows(reminders); setGoals(goalRows); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load reminders.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  function startCreate() {
    setEditing(null); setFrequency('daily'); setHour(9); setWeekday(1); setMonthday(1); setGoalId(''); setFormOpen(true);
  }
  function startEdit(reminder: Reminder) {
    setEditing(reminder); setFrequency(reminder.frequency); setHour(reminder.hourOfDay);
    setWeekday(reminder.dayOfWeek ?? 1); setMonthday(reminder.dayOfMonth ?? 1); setGoalId(reminder.goalId ?? ''); setFormOpen(true);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const input: ReminderInput = { frequency, hourOfDay: hour, goalId: goalId || null, enabled: editing?.enabled ?? true,
      ...(frequency === 'weekly' ? { dayOfWeek: weekday } : {}), ...(frequency === 'monthly' ? { dayOfMonth: monthday } : {}) };
    setBusy(true); setError('');
    try {
      if (editing) { const updated = await updateReminder(editing.id, input); setRows((current) => current.map((row) => row.id === updated.id ? updated : row)); }
      else { const created = await createReminder(input); setRows((current) => [created, ...current]); }
      setFormOpen(false); setEditing(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save reminder.'); }
    finally { setBusy(false); }
  }
  async function toggle(reminder: Reminder) {
    setBusy(true); setError('');
    try { const updated = await updateReminder(reminder.id, { enabled: !reminder.enabled }); setRows((current) => current.map((row) => row.id === updated.id ? updated : row)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update reminder.'); }
    finally { setBusy(false); }
  }
  async function remove(reminder: Reminder) {
    if (!window.confirm('Delete this reminder?')) return;
    setBusy(true); setError('');
    try { await deleteReminder(reminder.id); setRows((current) => current.filter((row) => row.id !== reminder.id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete reminder.'); }
    finally { setBusy(false); }
  }
  function description(reminder: Reminder) {
    const suffix = reminder.goalId ? ` · ${goals.find((goal) => goal.id === reminder.goalId)?.name ?? 'Goal'}` : '';
    if (reminder.frequency === 'daily') return `Every day at ${hourLabel(reminder.hourOfDay)}${suffix}`;
    if (reminder.frequency === 'weekly') return `Every ${dayNames[reminder.dayOfWeek ?? 0]} at ${hourLabel(reminder.hourOfDay)}${suffix}`;
    return `Day ${reminder.dayOfMonth} monthly at ${hourLabel(reminder.hourOfDay)}${suffix}`;
  }

  const inputClass = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100';
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><header className="mb-4 flex items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100"><Bell size={16}/>Saving reminders</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Nudges appear in your SaveMate notifications. Times use UTC.</p></div><button type="button" onClick={() => formOpen ? setFormOpen(false) : startCreate()} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white">{formOpen ? <X size={14}/> : <Plus size={14}/>}{formOpen ? 'Close' : 'New'}</button></header>
    {error && <p role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300"><AlertCircle size={15} className="mt-0.5 shrink-0"/>{error}</p>}
    {formOpen && <form onSubmit={submit} className="mb-4 space-y-3 rounded-lg bg-slate-50 dark:bg-slate-800 p-4"><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Frequency<select className={`${inputClass} mt-1`} value={frequency} onChange={(event) => setFrequency(event.target.value as Frequency)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Time<select className={`${inputClass} mt-1`} value={hour} onChange={(event) => setHour(Number(event.target.value))}>{Array.from({ length: 24 }, (_, value) => <option key={value} value={value}>{hourLabel(value)}</option>)}</select></label></div>
      {frequency === 'weekly' && <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Day of week<select className={`${inputClass} mt-1`} value={weekday} onChange={(event) => setWeekday(Number(event.target.value))}>{dayNames.map((day, value) => <option key={day} value={value}>{day}</option>)}</select></label>}
      {frequency === 'monthly' && <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Day of month<input className={`${inputClass} mt-1`} type="number" min={1} max={31} value={monthday} onChange={(event) => setMonthday(Number(event.target.value))}/></label>}
      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Linked goal (optional)<select className={`${inputClass} mt-1`} value={goalId} onChange={(event) => setGoalId(event.target.value)}><option value="">No goal</option>{goals.filter((goal) => goal.status === 'active').map((goal) => <option key={goal.id} value={goal.id}>{goal.name}</option>)}</select></label>
      <div className="flex justify-end gap-2"><button type="button" onClick={() => { setFormOpen(false); setEditing(null); }} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-300">Cancel</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin"/>}{editing ? 'Save changes' : 'Create reminder'}</button></div>
    </form>}
    {loading ? <p className="py-4 text-sm text-slate-500 dark:text-slate-400">Loading reminders…</p> : rows.length === 0 ? <p className="py-5 text-center text-sm text-slate-500 dark:text-slate-400">No reminders yet. Create one to stay on track.</p> : <ul className="space-y-2">{rows.map((reminder) => <li key={reminder.id} className="flex items-center gap-3 rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2.5"><div className="min-w-0 flex-1"><p className="truncate text-sm text-slate-900 dark:text-slate-100">{description(reminder)}</p><p className="text-xs text-slate-500 dark:text-slate-400">{reminder.enabled ? 'Active' : 'Paused'}{reminder.lastTriggeredAt ? ` · Last fired ${new Date(reminder.lastTriggeredAt).toLocaleString()}` : ''}</p></div><button type="button" disabled={busy} role="switch" aria-checked={reminder.enabled} aria-label={reminder.enabled ? 'Disable reminder' : 'Enable reminder'} onClick={() => void toggle(reminder)} className={`relative h-5 w-9 shrink-0 rounded-full transition ${reminder.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${reminder.enabled ? 'left-4' : 'left-0.5'}`}/></button><button type="button" disabled={busy} onClick={() => startEdit(reminder)} aria-label="Edit reminder" className="rounded p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"><Pencil size={14}/></button><button type="button" disabled={busy} onClick={() => void remove(reminder)} aria-label="Delete reminder" className="rounded p-1.5 text-slate-500 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950"><Trash2 size={14}/></button></li>)}</ul>}
  </section>;
}
