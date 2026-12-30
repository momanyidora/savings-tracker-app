'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Filter, Plus, RefreshCcw } from 'lucide-react';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { listAccounts, listGoals, listTransactions, type AccountSummary, type GoalSummary, type Transaction } from '@/lib/transactions';

const types = [
  { value: '', label: 'All types' }, { value: 'deposit', label: 'Deposits' },
  { value: 'withdrawal', label: 'Withdrawals' }, { value: 'transfer', label: 'Transfers' },
  { value: 'reversal', label: 'Reversals' },
];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [goals, setGoals] = useState<GoalSummary[]>([]);
  const [type, setType] = useState('');
  const [accountId, setAccountId] = useState('');
  const [goalId, setGoalId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [rows, accountRows, goalRows] = await Promise.all([
        listTransactions({ type: type || undefined, accountId: accountId || undefined, goalId: goalId || undefined, page: 1, pageSize: 50 }),
        listAccounts(), listGoals(),
      ]);
      setTransactions(rows); setAccounts(accountRows); setGoals(goalRows);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load transactions.');
    } finally { setLoading(false); }
  }, [type, accountId, goalId]);

  useEffect(() => { void load(); }, [load]);
  const filtered = Boolean(type || accountId || goalId);
  async function downloadCsv() {
    setExporting(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (type) query.set('type', type);
      if (accountId) query.set('accountId', accountId);
      if (goalId) query.set('goalId', goalId);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
      const response = await fetch(`${apiUrl}/export/transactions.csv?${query}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Could not export transactions. Please log in again and retry.');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `savemate-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(objectUrl);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not export transactions.'); }
    finally { setExporting(false); }
  }

  return <div className="mx-auto max-w-6xl p-6 lg:p-8">
    <header className="mb-6 flex items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Transactions</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every movement recorded in the ledger.</p></div>
      <div className="flex gap-2"><button type="button" onClick={() => void downloadCsv()} disabled={exporting} aria-label="Export transactions to CSV" title="Export CSV" className="rounded-lg border border-slate-300 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"><Download size={16} /></button><button type="button" onClick={() => void load()} aria-label="Refresh transactions" className="rounded-lg border border-slate-300 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"><RefreshCcw size={16} /></button><Link href="/transactions/new" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"><Plus size={16} />New</Link></div>
    </header>
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400"><Filter size={14} />Filters</div>
      <select aria-label="Filter by type" value={type} onChange={(event) => setType(event.target.value)} className="rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm">{types.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      <select aria-label="Filter by account" value={accountId} onChange={(event) => setAccountId(event.target.value)} className="rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm"><option value="">All accounts</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select>
      <select aria-label="Filter by goal" value={goalId} onChange={(event) => setGoalId(event.target.value)} className="rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm"><option value="">All goals</option>{goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.name}</option>)}</select>
      {filtered && <button type="button" onClick={() => { setType(''); setAccountId(''); setGoalId(''); }} className="ml-auto text-xs text-blue-600 hover:underline">Clear filters</button>}
    </div>
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {loading ? <div className="space-y-3 p-5">{[0, 1, 2, 3, 4].map((item) => <div key={item} className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />)}</div> :
        error ? <div role="alert" className="p-5 text-sm text-red-600">{error}</div> :
        transactions.length === 0 ? <div className="p-10 text-center"><p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{filtered ? 'No transactions match those filters.' : 'No transactions yet.'}</p>{!filtered && <Link href="/transactions/new" className="text-sm font-medium text-blue-600 hover:underline">Record your first transaction →</Link>}</div> :
        transactions.map((transaction) => <TransactionRow key={transaction.id} txn={transaction} onReversed={() => void load()} />)}
    </div>
    {!loading && !error && transactions.length === 50 && <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">Showing the latest 50 transactions.</p>}
  </div>;
}
