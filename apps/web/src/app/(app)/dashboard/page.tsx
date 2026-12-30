'use client';

import { useEffect, useState } from 'react';
import { Activity, Target, TrendingUp, Wallet } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { approximate, formatMinor } from '@/lib/format';
import type { ActivityItem, Consistency, GoalPerf, Overview, TrendPoint } from '@/lib/types';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SavingsChart } from '@/components/dashboard/SavingsChart';
import { DepositWithdrawalChart } from '@/components/dashboard/DepositWithdrawalChart';
import { GoalProgressList } from '@/components/dashboard/GoalProgressList';
import { RecentActivity } from '@/components/dashboard/RecentActivity';

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [goals, setGoals] = useState<GoalPerf[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [consistency, setConsistency] = useState<Consistency | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Overview>('/analytics/overview'),
      apiFetch<{ points: TrendPoint[] }>('/analytics/savings-trends?months=12'),
      apiFetch<{ goals: GoalPerf[] }>('/analytics/goals'),
      apiFetch<{ activity: ActivityItem[] }>('/analytics/activity?limit=8'),
      apiFetch<Consistency>('/analytics/consistency'),
    ]).then(([summary, trendResult, goalResult, activityResult, consistencyResult]) => {
      if (!active) return;
      setOverview(summary); setTrends(trendResult.points); setGoals(goalResult.goals);
      setActivity(activityResult.activity); setConsistency(consistencyResult);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load dashboard');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="mx-auto max-w-7xl space-y-4 p-6 lg:p-8" aria-label="Loading dashboard">
    <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
  </div>;
  if (error) return <div className="p-8"><div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div></div>;
  if (!overview) return null;

  return <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Dashboard</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Welcome back. Here&apos;s your savings snapshot.</p></div>
      <div className="flex gap-2"><a href="/transactions/new?type=deposit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ Add Money</a><a href="/goals/new" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">New Goal</a></div>
    </header>
    {overview.conversionPending && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">{overview.accountsExcludedByCurrency} account{overview.accountsExcludedByCurrency === 1 ? '' : 's'} excluded because no stored exchange rate is available.</div>}
    {overview.convertedAccountCount > 0 && <div className="-mt-4 text-[10px] text-slate-400">{overview.convertedAccountCount} account{overview.convertedAccountCount === 1 ? '' : 's'} converted using latest stored rates. Converted totals are approximate.</div>}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard label="Total Savings" value={overview.convertedAccountCount ? approximate(overview.totalSavingsFormatted) : overview.totalSavingsFormatted} title={overview.convertedAccountCount ? overview.conversionNotes.map((note) => `${note.fromCurrency}→${overview.displayCurrency} ${note.rate} · ${new Date(note.fetchedAt).toLocaleDateString()}`).join('\n') : undefined} hint={`${overview.displayCurrency} · ${overview.transactionCount} transactions`} accent="blue" icon={<Wallet size={16} />} />
      <KpiCard label="Saved This Month" value={formatMinor(overview.monthDepositsMinor, overview.displayCurrency)} hint={`Net ${formatMinor(overview.monthNetMinor, overview.displayCurrency)}`} accent="green" icon={<TrendingUp size={16} />} />
      <KpiCard label="Active Goals" value={String(overview.activeGoals)} hint={`${overview.completedGoals} completed · ${overview.overallGoalProgressPct}% overall`} accent="amber" icon={<Target size={16} />} />
      <KpiCard label="Savings Streak" value={`${consistency?.currentStreakMonths ?? 0} mo`} hint={`Longest ${consistency?.longestStreakMonths ?? 0} mo · ${consistency?.consistencyPct ?? 0}% consistency`} accent="slate" icon={<Activity size={16} />} />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><div className="lg:col-span-2"><SavingsChart points={trends} currency={overview.displayCurrency} /></div><GoalProgressList goals={goals} /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><div className="lg:col-span-2"><DepositWithdrawalChart points={trends} currency={overview.displayCurrency} /></div><RecentActivity items={activity} /></div>
    {consistency && <section className="flex flex-wrap gap-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm">
      <div><div className="text-slate-500 dark:text-slate-400">Consistency</div><div className="font-semibold text-slate-900 dark:text-slate-100">{consistency.consistencyPct}%</div><div className="text-xs text-slate-500 dark:text-slate-400">{consistency.monthsWithDeposit} / {consistency.monthsTracked} active months</div></div>
      <div><div className="text-slate-500 dark:text-slate-400">Best Month</div><div className="font-semibold text-slate-900 dark:text-slate-100">{consistency.bestMonth ? formatMinor(consistency.bestMonth.depositsMinor, overview.displayCurrency) : '—'}</div><div className="text-xs text-slate-500 dark:text-slate-400">{consistency.bestMonth?.month ?? 'No deposits yet'}</div></div>
      <div><div className="text-slate-500 dark:text-slate-400">Current Streak</div><div className="font-semibold text-slate-900 dark:text-slate-100">{consistency.currentStreakMonths} months</div><div className="text-xs text-slate-500 dark:text-slate-400">Longest: {consistency.longestStreakMonths} months</div></div>
    </section>}
  </div>;
}
