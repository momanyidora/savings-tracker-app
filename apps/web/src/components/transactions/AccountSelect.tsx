'use client';

import { useId } from 'react';
import type { AccountSummary } from '@/lib/transactions';

interface Props { accounts: AccountSummary[]; value: string; onChange: (id: string) => void; label?: string; excludeId?: string; error?: string }
export function AccountSelect({ accounts, value, onChange, label = 'Account', excludeId, error }: Props) {
  const id = useId();
  const options = accounts.filter((account) => account.status === 'active' && account.id !== excludeId);
  return <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</label>
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 ${error ? 'border-red-400' : 'border-slate-300'}`}>
      <option value="">Select account…</option>
      {options.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currencyCode} · {account.formatted}</option>)}
    </select>
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>;
}
