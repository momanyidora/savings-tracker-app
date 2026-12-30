import type { ActivityItem } from '@/lib/types';
import { relativeTime } from '@/lib/format';

const colors: Record<string, string> = {
  deposit: 'text-green-700 bg-green-50', withdrawal: 'text-red-700 bg-red-50',
  transfer: 'text-blue-700 bg-blue-50', reversal: 'text-amber-700 bg-amber-50',
  adjustment: 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800',
};

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
    <h2 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">Recent Activity</h2>
    {!items.length ? <p className="text-sm text-slate-500 dark:text-slate-400">No transactions yet.</p> :
      <ul className="divide-y divide-slate-100">{items.map((item) => {
        const primary = item.entries[0];
        const amount = primary ? Number(primary.amountMinor) : 0;
        return <li key={item.id} className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-start gap-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${colors[item.type] ?? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}>{item.type}</span>
            <div className="min-w-0"><div className="truncate text-sm text-slate-800">{item.description ?? item.type}</div><div className="text-xs text-slate-500 dark:text-slate-400">{primary?.accountName} · {relativeTime(item.occurredAt)}</div></div>
          </div>
          {primary && <span className={`shrink-0 text-sm font-medium ${amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>{amount >= 0 ? '+' : ''}{primary.formatted}</span>}
        </li>;
      })}</ul>}
  </section>;
}
