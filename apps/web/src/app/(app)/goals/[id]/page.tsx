'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Archive, ArrowLeft, CheckCircle2, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { deleteGoalApi, getGoalDetail, Goal, GoalHistoryEntry, updateGoalApi } from '@/lib/goals-client';

export default function GoalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [history, setHistory] = useState<GoalHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await getGoalDetail(id);
      setGoal(result.goal);
      setHistory(result.history);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load goal.');
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  async function setStatus(status: string) {
    if (busy) return;
    setBusy(true);
    try { await updateGoalApi(id, { status }); await load(); }
    catch (reason) { setError(humanize(reason instanceof Error ? reason.message : 'Could not update goal.')); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!goal || busy || !window.confirm('Delete this goal permanently? Only possible with zero allocations.')) return;
    setBusy(true);
    try { await deleteGoalApi(id); router.push('/goals'); }
    catch (reason) { setError(humanize(reason instanceof Error ? reason.message : 'Could not delete goal.')); setBusy(false); }
  }

  if (loading) return <main className="mx-auto max-w-3xl space-y-4 p-6"><div className="h-8 w-32 animate-pulse rounded bg-slate-200"/><div className="h-40 animate-pulse rounded-xl border bg-white dark:bg-slate-900"/></main>;
  if (!goal) return <main className="p-6"><p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error ?? 'Goal not found'}</p></main>;
  const allocated = BigInt(goal.allocatedMinor);
  const target = BigInt(goal.targetAmountMinor);
  const remaining = target > allocated ? target - allocated : 0n;
  const remainingFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: goal.currencyCode }).format(
    Number(remaining) / (['UGX', 'JPY'].includes(goal.currencyCode) ? 1 : 100),
  );

  return <main className="mx-auto max-w-3xl p-6 lg:p-8">
    <Link href="/goals" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300"><ArrowLeft size={16}/>Back to goals</Link>
    <section className="mb-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <div className="mb-4 flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex items-center gap-2"><h1 className="truncate text-2xl font-semibold text-slate-900 dark:text-slate-100">{goal.name}</h1><span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-600 dark:text-slate-300">{goal.status}</span></div>
        {goal.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{goal.description}</p>}<div className="mt-2 flex gap-3 text-xs capitalize text-slate-500 dark:text-slate-400">{goal.category && <span>{goal.category}</span>}{goal.targetDate && <span>Target: {goal.targetDate}</span>}<span>{goal.priority} priority</span></div></div></div>
      <div className="space-y-2"><div className="flex justify-between text-sm"><span className="font-medium">{goal.formatted.allocated}</span><span className="text-slate-500 dark:text-slate-400">of {goal.formatted.target}</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${goal.status === 'completed' ? 'bg-green-500' : 'bg-blue-600'}`} style={{ width: `${goal.progressPct}%` }}/></div><div className="flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>{goal.progressPct}% complete</span>{remaining > 0n && <span>{remainingFormatted} remaining</span>}</div></div>
      {goal.status === 'active' && <div className="mt-5 flex flex-wrap gap-2 border-t pt-4"><Link href={`/transactions/new?type=deposit&goalId=${goal.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"><Plus size={14}/>Add funds</Link><button onClick={() => setStatus('paused')} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm"><Pause size={14}/>Pause</button><button onClick={() => setStatus('completed')} disabled={busy || allocated < target} title={allocated < target ? 'Fully fund the goal first' : 'Mark as completed'} className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm disabled:opacity-50"><CheckCircle2 size={14}/>Complete</button></div>}
      {goal.status === 'paused' && <div className="mt-5 border-t pt-4"><button onClick={() => setStatus('active')} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"><Play size={14}/>Resume</button></div>}
      {goal.status === 'completed' && <p className="mt-5 border-t pt-4 text-sm font-medium text-green-700"><CheckCircle2 className="mr-2 inline" size={16}/>Goal achieved!</p>}
    </section>
    {error && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{humanize(error)}</p>}
    <section className="mb-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"><h2 className="border-b px-5 py-3 text-sm font-semibold">Contribution history</h2>{history.length ? <ul className="divide-y divide-slate-100">{history.map((item) => { const positive = !item.amountMinor.startsWith('-'); return <li key={item.allocationId} className="flex items-center justify-between px-5 py-3"><div><p className="text-sm">{item.description || item.type}</p><p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(item.occurredAt)} · {item.type}</p></div><span className={`text-sm font-medium ${positive ? 'text-green-600' : 'text-red-600'}`}>{positive ? '+' : ''}{item.formatted}</span></li>; })}</ul> : <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">No contributions yet. Record a deposit and allocate it to this goal.</p>}</section>
    <section className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div><p className="text-sm font-medium">Manage goal</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Archiving or deleting requires zero allocations.</p></div><div className="flex gap-2">{goal.status === 'archived' ? <button onClick={() => setStatus('active')} disabled={busy} className="rounded-lg border px-3 py-1.5 text-sm">Restore</button> : <button onClick={() => setStatus('archived')} disabled={busy || allocated > 0n} title={allocated > 0n ? 'Unallocate funds before archiving' : 'Archive goal'} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"><Archive size={14}/>Archive</button>}<button onClick={remove} disabled={busy || allocated > 0n} title={allocated > 0n ? 'Unallocate funds before deleting' : 'Delete goal permanently'} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 disabled:opacity-50"><Trash2 size={14}/>Delete</button></div></section>
  </main>;
}

function humanize(message: string) {
  const messages: Record<string, string> = { NOT_FULLY_FUNDED: 'This goal is not fully funded yet.', HAS_ALLOCATIONS: 'Remove all allocations before archiving or deleting.', TARGET_NOT_POSITIVE: 'Target must be greater than zero.' };
  return messages[message] ?? message;
}
