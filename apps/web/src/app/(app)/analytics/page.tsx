'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Download } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatMinor } from '@/lib/format';
import type { AccountRow, Consistency, GoalPerf, Overview, TrendPoint } from '@/lib/types';
import { SavingsChart } from '@/components/dashboard/SavingsChart';
import { DepositWithdrawalChart } from '@/components/dashboard/DepositWithdrawalChart';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [consistency, setConsistency] = useState<Consistency | null>(null);
  const [goals, setGoals] = useState<GoalPerf[]>([]);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Overview>('/analytics/overview'), apiFetch<{ points: TrendPoint[] }>('/analytics/savings-trends?months=12'),
      apiFetch<Consistency>('/analytics/consistency'), apiFetch<{ goals: GoalPerf[] }>('/analytics/goals'),
      apiFetch<{ accounts: AccountRow[] }>('/analytics/accounts'),
    ]).then(([ov, trend, con, goalRows, accountRows]) => {
      if (!active) return;
      setOverview(ov); setTrends(trend.points); setConsistency(con); setGoals(goalRows.goals); setAccounts(accountRows.accounts);
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load analytics.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function exportCsv() {
    setExporting(true); setError('');
    try {
      const url = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
      const response = await fetch(`${url}/export/transactions.csv`, { credentials: 'include' });
      if (!response.ok) throw new Error('Could not export transactions. Please log in and retry.');
      const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); const anchor = document.createElement('a');
      anchor.href = objectUrl; anchor.download = `savemate-transactions-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); URL.revokeObjectURL(objectUrl);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not export transactions.'); }
    finally { setExporting(false); }
  }

  if (loading) return <main className="mx-auto max-w-6xl space-y-4 p-6 lg:p-8"><div className="h-8 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800"/><div className="h-24 animate-pulse rounded-xl bg-white dark:bg-slate-900"/></main>;
  if (error) return <main className="mx-auto max-w-6xl p-6 lg:p-8"><p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p></main>;
  if (!overview) return null;

  return <main className="mx-auto max-w-6xl space-y-6 p-6 lg:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100"><BarChart3 size={22} className="text-blue-600"/>Analytics</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Trends, consistency, and goal performance.</p></div><button onClick={() => void exportCsv()} disabled={exporting} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"><Download size={15}/>{exporting ? 'Exporting…' : 'Export CSV'}</button></header>
    <section className="grid gap-4 sm:grid-cols-3"><Stat label="Total savings" value={overview.totalSavingsFormatted} sub={`${overview.displayCurrency}${overview.conversionPending ? ` · ${overview.accountsExcludedByCurrency} account(s) excluded` : ''}`}/><Stat label="Deposited this month" value={overview.monthDepositsFormatted} sub={`Withdrawn ${overview.monthWithdrawalsFormatted}`}/><Stat label="Overall goal progress" value={`${overview.overallGoalProgressPct}%`} sub="allocated / target"/></section>
    <SavingsChart points={trends} currency={overview.displayCurrency}/><DepositWithdrawalChart points={trends} currency={overview.displayCurrency}/>
    {consistency && <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><h2 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">Savings consistency</h2><div className="grid grid-cols-2 gap-4 sm:grid-cols-4"><Mini label="Consistency" value={`${consistency.consistencyPct}%`} sub={`${consistency.monthsWithDeposit}/${consistency.monthsTracked} active months`}/><Mini label="Current streak" value={`${consistency.currentStreakMonths} mo`} sub="in a row"/><Mini label="Longest streak" value={`${consistency.longestStreakMonths} mo`} sub="personal best"/><Mini label="Best month" value={consistency.bestMonth ? formatMinor(consistency.bestMonth.depositsMinor, overview.displayCurrency) : '—'} sub={consistency.bestMonth?.month ?? 'no deposits yet'}/></div></section>}
    <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"><h2 className="border-b border-slate-100 dark:border-slate-800 px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">Goal performance</h2>{goals.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead className="text-left text-xs text-slate-500 dark:text-slate-400"><tr>{['Goal','Progress','Allocated','Target','Pace / mo'].map((x) => <th key={x} className="px-5 py-2 font-medium">{x}</th>)}</tr></thead><tbody>{goals.map((goal) => <tr key={goal.id} className="border-t border-slate-100 dark:border-slate-800"><td className="px-5 py-3"><Link href={`/goals/${goal.id}`} className="text-slate-900 dark:text-slate-100 hover:text-blue-600">{goal.name}</Link></td><td className="px-5 py-3">{goal.progressPct}%</td><td className="px-5 py-3">{formatMinor(goal.allocatedMinor, goal.currencyCode)}</td><td className="px-5 py-3">{formatMinor(goal.targetAmountMinor, goal.currencyCode)}</td><td className="px-5 py-3">{goal.monthlyPaceNeededMinor ? formatMinor(goal.monthlyPaceNeededMinor, goal.currencyCode) : '—'}</td></tr>)}</tbody></table></div> : <p className="p-5 text-sm text-slate-500">No goals yet.</p>}</section>
    <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"><h2 className="border-b border-slate-100 dark:border-slate-800 px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">Account balances</h2>{accounts.length ? accounts.map((account) => <div key={account.id} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-3 last:border-0"><div><Link href={`/accounts/${account.id}`} className="text-sm text-slate-900 dark:text-slate-100 hover:text-blue-600">{account.name}</Link><p className="text-xs capitalize text-slate-500 dark:text-slate-400">{account.accountType.replace('_', ' ')} · {account.currencyCode}</p></div><span className="text-sm font-medium text-slate-900 dark:text-slate-100">{account.formatted}</span></div>) : <p className="p-5 text-sm text-slate-500">No accounts yet.</p>}</section>
  </main>;
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) { return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p></section>; }
function Mini({ label, value, sub }: { label: string; value: string; sub: string }) { return <div><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</p><p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p></div>; }
