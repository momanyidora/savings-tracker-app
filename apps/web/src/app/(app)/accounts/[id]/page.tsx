'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { AccountEditModal } from '@/components/accounts/AccountEditModal';
import { Account, AccountEntry, deleteAccountApi, getAccountDetail, updateAccountApi } from '@/lib/accounts-client';

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [entries, setEntries] = useState<AccountEntry[]>([]);
  const [formatted, setFormatted] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const load = useCallback(async () => { try { const data = await getAccountDetail(id); setAccount(data.account); setEntries(data.entries); setFormatted(data.formatted); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load account'); } }, [id]);
  useEffect(() => { void load(); }, [load]);

  async function archive() { if (!account || !window.confirm('Archive this account? It must have zero balance.')) return; setBusy(true); try { await updateAccountApi(id, { status: 'archived' }); router.push('/accounts'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not archive'); setBusy(false); } }
  async function restore() { setBusy(true); try { await updateAccountApi(id, { status: 'active' }); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not restore'); } finally { setBusy(false); } }
  async function remove() { if (!window.confirm('Delete this account permanently? It must have no transaction history.')) return; setBusy(true); try { await deleteAccountApi(id); router.push('/accounts'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete'); setBusy(false); } }

  if (error && !account) return <main className="p-6"><p role="alert" className="text-red-700">{error}</p></main>;
  if (!account) return <main className="p-6 text-slate-500 dark:text-slate-400">Loading account…</main>;
  return <main className="mx-auto max-w-3xl p-6 lg:p-8"><Link href="/accounts" className="text-sm text-slate-500 dark:text-slate-400">← Back to accounts</Link>
    <section className="my-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"><div className="flex justify-between gap-3"><div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{account.name}</h1><button type="button" onClick={() => setEditOpen(true)} title="Edit account" aria-label="Edit account" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"><Pencil size={15}/></button></div><p className="mt-1 text-sm capitalize text-slate-500 dark:text-slate-400">{account.accountType.replace('_', ' ')} · {account.currencyCode} · {account.status}</p></div><div className="text-right text-xl font-semibold text-slate-900 dark:text-slate-100">{formatted}<p className="text-xs font-normal text-slate-500 dark:text-slate-400">Current balance</p></div></div>
      {account.status === 'active' && <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-4"><Link className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white" href={`/transactions/new?type=deposit&accountId=${id}`}>Deposit</Link><Link className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300" href={`/transactions/new?type=withdrawal&accountId=${id}`}>Withdraw</Link><Link className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300" href={`/transactions/new?type=transfer&fromAccountId=${id}`}>Transfer</Link></div>}</section>
    {error && <p role="alert" className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"><h2 className="border-b border-slate-100 dark:border-slate-800 p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Recent movements</h2>{entries.length ? entries.map((entry) => <div key={entry.transactionId} className="flex justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3 text-sm last:border-0"><div><p className="capitalize text-slate-900 dark:text-slate-100">{entry.type.replace('_', ' ')}</p><p className="text-xs text-slate-500 dark:text-slate-400">{entry.description || '—'} · {new Date(entry.occurredAt).toLocaleDateString()}</p></div><span className="text-slate-900 dark:text-slate-100">{entry.formatted}</span></div>) : <p className="p-5 text-sm text-slate-500 dark:text-slate-400">No movements yet.</p>}</section>
    <section className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"><p className="text-sm text-slate-600 dark:text-slate-300">Account actions</p><div className="flex gap-2">{account.status === 'active' ? <button disabled={busy} onClick={() => void archive()} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-300">Archive</button> : <><button disabled={busy} onClick={() => void restore()} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-300">Restore</button><button disabled={busy} onClick={() => void remove()} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">Delete</button></>}</div></section>
    <AccountEditModal account={account} open={editOpen} onClose={() => setEditOpen(false)} onUpdated={() => { void load(); }}/>
  </main>;
}
