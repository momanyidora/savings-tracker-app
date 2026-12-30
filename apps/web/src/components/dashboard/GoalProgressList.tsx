import Link from 'next/link';
import type { GoalPerf } from '@/lib/types';
import { formatDate, formatMinor } from '@/lib/format';

export function GoalProgressList({ goals }: { goals: GoalPerf[] }) {
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
    <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-slate-900 dark:text-slate-100">Goals Overview</h2><Link href="/goals" className="text-xs text-blue-600 hover:underline">View all →</Link></div>
    {!goals.length ? <p className="text-sm text-slate-500 dark:text-slate-400">No goals yet. <Link href="/goals/new" className="text-blue-600 hover:underline">Create your first goal →</Link></p> :
      <div className="space-y-4">{goals.slice(0, 5).map((goal) => <div key={goal.id}>
        <div className="mb-1 flex justify-between gap-2 text-sm"><span className="font-medium text-slate-700 dark:text-slate-200">{goal.name}</span><span className="text-right text-slate-500 dark:text-slate-400">{formatMinor(goal.allocatedMinor, goal.currencyCode)} / {formatMinor(goal.targetAmountMinor, goal.currencyCode)}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${goal.progressPct}%` }} /></div>
        <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>{goal.progressPct}% complete</span>{goal.targetDate && <span>Target {formatDate(goal.targetDate)}</span>}</div>
      </div>)}</div>}
  </section>;
}
