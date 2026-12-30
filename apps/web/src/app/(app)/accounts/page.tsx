'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Archive, Plus, Wallet } from 'lucide-react';
import { Account, listAccountsFull } from '@/lib/accounts-client';

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { listAccountsFull().then(setAccounts).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  const active = accounts.filter((a) => a.status === 'active'); const archived = accounts.filter((a) => a.status === 'archived');
  return <main className="mx-auto max-w-5xl p-6 lg:p-8"><header className="mb-6 flex items-center justify-between"><div><h1 className="text-2xl font-semibold">Accounts</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Where your money is held. Each account has one currency.</p></div><Link href="/accounts/new" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"><Plus size={16}/>New account</Link></header>
  {loading ? <p className="text-sm text-slate-500 dark:text-slate-400">Loading accounts…</p> : error ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p> : !accounts.length ? <section className="rounded-xl border bg-white dark:bg-slate-900 p-12 text-center"><Wallet className="mx-auto mb-3 text-slate-300"/><p className="mb-3 text-sm text-slate-600 dark:text-slate-300">No accounts yet.</p><Link className="text-sm text-blue-600" href="/accounts/new">Create your first account</Link></section> : <><div className="space-y-3">{active.map((a) => <Link key={a.id} href={`/accounts/${a.id}`} className="flex items-center justify-between rounded-xl border bg-white dark:bg-slate-900 p-4 hover:border-blue-300"><div><p className="font-medium">{a.name}</p><p className="mt-1 text-xs capitalize text-slate-500 dark:text-slate-400">{a.accountType.replace('_',' ')} · {a.currencyCode}</p></div><strong>{a.formatted}</strong></Link>)}</div>{archived.length > 0 && <section className="mt-8"><h2 className="mb-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Archive size={14}/>Archived</h2><div className="space-y-2">{archived.map((a)=><Link key={a.id} href={`/accounts/${a.id}`} className="flex justify-between rounded-xl border bg-white dark:bg-slate-900 p-4 text-sm text-slate-500 dark:text-slate-400"><span>{a.name}</span><span>{a.formatted}</span></Link>)}</div></section>}</>}</main>;
}
