'use client';

import { useState } from 'react';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { formatDate, formatMinor } from '@/lib/format';
import { reverseTransaction, type Transaction } from '@/lib/transactions';
import { useIdempotencyKey } from '@/lib/useIdempotency';

const badges: Record<string, string> = {
  deposit: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400', withdrawal: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
  transfer: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400', reversal: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  adjustment: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
};

export function TransactionRow({ txn, onReversed }: { txn: Transaction; onReversed: () => void }) {
  const idempotency = useIdempotencyKey();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const primary = txn.type === 'transfer' ? txn.entries.find((entry) => entry.amountMinor.startsWith('-')) ?? txn.entries[0] : txn.entries[0];
  const amountEntry = txn.type === 'transfer' ? { ...primary, amountMinor: primary?.amountMinor.replace('-', '') ?? '0' } : primary;
  const isNegative = Boolean(primary?.amountMinor.startsWith('-') && txn.type !== 'transfer');

  async function reverse() {
    if (busy || txn.status === 'reversed' || txn.type === 'reversal') return;
    if (!window.confirm('Reverse this transaction? This records a compensating entry. Nothing is deleted.')) return;
    setBusy(true); setError(null);
    try { await reverseTransaction({ transactionId: txn.id, idempotencyKey: idempotency.get() }); onReversed(); }
    catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not reverse this transaction.');
      if (reason instanceof ApiError && reason.status !== undefined && reason.status < 500) idempotency.rotate();
      setBusy(false);
    }
  }

  return <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-3 last:border-0 sm:gap-4">
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${badges[txn.type] ?? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}>{txn.type}</span>
    <div className="min-w-0 flex-1">
      <div className="truncate text-sm text-slate-900 dark:text-slate-100">{txn.description || txn.type}{txn.status === 'reversed' && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-700">reversed</span>}</div>
      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{txn.entries.map((entry) => `${entry.accountName} ${entry.amountMinor.startsWith('-') ? '' : '+'}${entry.formatted}`).join(' · ')} · {formatDate(txn.occurredAt)}</div>
      {error && <div role="alert" className="mt-1 flex items-center gap-1 text-xs text-red-600"><AlertCircle size={12} />{error}</div>}
    </div>
    {amountEntry && <div className={`shrink-0 text-sm font-medium ${isNegative ? 'text-red-600' : 'text-green-600'}`}>{isNegative ? '−' : '+'}{formatMinor(amountEntry.amountMinor, amountEntry.currencyCode)}</div>}
    {txn.status !== 'reversed' && txn.type !== 'reversal' && <button type="button" onClick={reverse} disabled={busy} title="Reverse this transaction" aria-label={`Reverse ${txn.description || txn.type}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:bg-slate-800 hover:text-slate-700 dark:text-slate-200 disabled:opacity-50">{busy ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}</button>}
  </div>;
}
