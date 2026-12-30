import type { ReactNode } from 'react';

interface Props { label: string; value: string; hint?: string; title?: string; accent?: 'blue' | 'green' | 'amber' | 'slate'; icon?: ReactNode }
const accents = {
  blue: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950', green: 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-950',
  amber: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950', slate: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
};

export function KpiCard({ label, value, hint, title, accent = 'blue', icon }: Props) {
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-sm text-slate-500 dark:text-slate-400">{label}</span>
      {icon && <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${accents[accent]}`}>{icon}</span>}
    </div>
    <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100" title={title}>{value}</div>
    {hint && <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
  </section>;
}
