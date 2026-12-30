'use client';

import { useId } from 'react';
import type { GoalSummary } from '@/lib/transactions';

interface Props { goals: GoalSummary[]; value: string; onChange: (id: string) => void; label?: string; currency?: string; optional?: boolean; hint?: string }
export function GoalSelect({ goals, value, onChange, label = 'Allocate to goal', currency, optional, hint }: Props) {
  const id = useId();
  const options = goals.filter((goal) => goal.status === 'active' && (!currency || goal.currencyCode === currency));
  return <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label} {optional && <span className="font-normal text-slate-400">(optional)</span>}</label>
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100">
      <option value="">— None —</option>{options.map((goal) => <option key={goal.id} value={goal.id}>{goal.name} · {goal.currencyCode} · {goal.progressPct}% saved</option>)}
    </select>
    {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
  </div>;
}
