'use client';

import { useId } from 'react';

interface Props { value: string; onChange: (value: string) => void; currency: string; label?: string; hint?: string; error?: string; disabled?: boolean }
const zeroDecimalCurrencies = new Set(['JPY', 'UGX']);

export function AmountInput({ value, onChange, currency, label = 'Amount', hint, error, disabled }: Props) {
  const id = useId();
  const decimals = zeroDecimalCurrencies.has(currency) ? 0 : 2;
  const pattern = decimals ? /^\d*\.?\d{0,2}$/ : /^\d*$/;
  return <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</label>
    <div className={`flex items-center rounded-lg border bg-white dark:bg-slate-900 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 ${error ? 'border-red-400' : 'border-slate-300'}`}>
      <span className="px-3 text-sm font-medium text-slate-500 dark:text-slate-400">{currency}</span>
      <input id={id} aria-label={`${label} in ${currency}`} type="text" inputMode="decimal" value={value} disabled={disabled}
        onChange={(event) => { const next = event.target.value.replace(/[^0-9.]/g, ''); if (pattern.test(next)) onChange(next); }}
        placeholder={decimals ? '0.00' : '0'} className="flex-1 bg-transparent py-2.5 pr-3 text-lg font-medium text-slate-900 dark:text-slate-100 outline-none disabled:text-slate-400" />
    </div>
    {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
  </div>;
}
