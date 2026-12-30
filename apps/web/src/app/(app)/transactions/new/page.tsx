'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { listAccounts, listGoals, type AccountSummary, type GoalSummary } from '@/lib/transactions';

type Mode = 'deposit' | 'withdrawal' | 'transfer';
function NewTransactionContent() {
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get('type');
  const initialMode: Mode = requestedMode === 'withdrawal' || requestedMode === 'transfer' ? requestedMode : 'deposit';
  const initialAccountId = searchParams.get('accountId') ?? undefined;
  const initialFromAccountId = searchParams.get('fromAccountId') ?? undefined;
  const initialGoalId = searchParams.get('goalId') ?? undefined;
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [goals, setGoals] = useState<GoalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listAccounts(), listGoals()]).then(([accountRows, goalRows]) => {
      if (active) { setAccounts(accountRows); setGoals(goalRows); }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load accounts.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <div className="mx-auto max-w-xl p-6">
    <Link href="/transactions" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100"><ArrowLeft size={16} />Back to transactions</Link>
    <h1 className="mb-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">New Transaction</h1>
    <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Record a deposit, withdrawal, or transfer.</p>
    {loading ? <div className="animate-pulse space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div className="h-10 rounded bg-slate-100 dark:bg-slate-800" /><div className="h-12 rounded bg-slate-100 dark:bg-slate-800" /><div className="h-12 rounded bg-slate-100 dark:bg-slate-800" /></div> :
      error ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> :
      accounts.every((account) => account.status !== 'active') ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">You need at least one active account before recording a transaction. <Link href="/accounts/new" className="ml-1 underline">Create an account →</Link></div> :
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><TransactionForm key={`${initialMode}:${initialAccountId ?? ''}:${initialFromAccountId ?? ''}:${initialGoalId ?? ''}`} accounts={accounts} goals={goals} initialMode={initialMode} initialAccountId={initialAccountId} initialFromAccountId={initialFromAccountId} initialGoalId={initialGoalId} /></div>}
  </div>;
}

export default function NewTransactionPage() {
  return <Suspense fallback={<div className="mx-auto max-w-xl p-6"><div className="h-8 w-40 animate-pulse rounded bg-slate-200" /></div>}><NewTransactionContent /></Suspense>;
}
