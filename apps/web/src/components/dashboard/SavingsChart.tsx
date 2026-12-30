'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '@/lib/types';
import { minorToNumber, formatMinor } from '@/lib/format';
import { useTheme } from '@/components/ThemeProvider';

export function SavingsChart({ points, currency }: { points: TrendPoint[]; currency: string }) {
  const { resolved } = useTheme();
  const axisColor = resolved === 'dark' ? '#94A3B8' : '#64748B';
  const gridColor = resolved === 'dark' ? '#334155' : '#E2E8F0';
  const tooltipBg = resolved === 'dark' ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = resolved === 'dark' ? '#334155' : '#E2E8F0';
  const tooltipText = resolved === 'dark' ? '#E2E8F0' : '#0F172A';
  const data = points.map((point) => ({ ...point, cumulative: minorToNumber(point.cumulativeMinor, currency) }));
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
    <div className="mb-4 flex items-center justify-between">
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">Savings Growth</h2>
      <span className="text-xs text-slate-500 dark:text-slate-400">Last 12 months · {currency}</span>
    </div>
    {!data.length ? <div className="flex h-64 items-center justify-center text-sm text-slate-400">No activity yet. Record a deposit to see your growth curve.</div> :
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs><linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} /><stop offset="95%" stopColor="#2563EB" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 8, border: `1px solid ${tooltipBorder}`, background: tooltipBg, color: tooltipText, fontSize: 12 }} labelStyle={{ color: tooltipText }} formatter={(value) => formatMinor(String(Math.round(Number(value) * 10 ** (currency === 'JPY' || currency === 'UGX' ? 0 : 2))), currency)} />
          <Area type="monotone" dataKey="cumulative" name="Savings" stroke="#2563EB" strokeWidth={2} fill="url(#savingsGradient)" />
        </AreaChart>
      </ResponsiveContainer>}
  </section>;
}
