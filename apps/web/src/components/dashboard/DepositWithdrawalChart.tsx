'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '@/lib/types';
import { formatMinor, minorToNumber } from '@/lib/format';
import { useTheme } from '@/components/ThemeProvider';

export function DepositWithdrawalChart({ points, currency }: { points: TrendPoint[]; currency: string }) {
  const { resolved } = useTheme();
  const axisColor = resolved === 'dark' ? '#94A3B8' : '#64748B';
  const gridColor = resolved === 'dark' ? '#334155' : '#E2E8F0';
  const tooltipBg = resolved === 'dark' ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = resolved === 'dark' ? '#334155' : '#E2E8F0';
  const tooltipText = resolved === 'dark' ? '#E2E8F0' : '#0F172A';
  const data = points.map((point) => ({ label: point.label, Deposits: minorToNumber(point.depositsMinor, currency), Withdrawals: minorToNumber(point.withdrawalsMinor, currency) }));
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
    <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-slate-900 dark:text-slate-100">Deposits vs Withdrawals</h2><span className="text-xs text-slate-500 dark:text-slate-400">{currency}</span></div>
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius: 8, border: `1px solid ${tooltipBorder}`, background: tooltipBg, color: tooltipText, fontSize: 12 }} labelStyle={{ color: tooltipText }} formatter={(value) => formatMinor(String(Math.round(Number(value) * 10 ** (currency === 'JPY' || currency === 'UGX' ? 0 : 2))), currency)} />
        <Legend wrapperStyle={{ fontSize: 12, color: tooltipText }} />
        <Bar dataKey="Deposits" fill="#16A34A" radius={[4, 4, 0, 0]} /><Bar dataKey="Withdrawals" fill="#DC2626" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </section>;
}
