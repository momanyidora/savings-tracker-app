'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { updateAccountApi, type Account } from '@/lib/accounts-client';

const TYPES = [
  { value: 'cash', label: 'Cash' }, { value: 'bank', label: 'Bank account' },
  { value: 'mobile_money', label: 'Mobile money' }, { value: 'savings', label: 'Savings account' },
  { value: 'foreign', label: 'Foreign currency' }, { value: 'other', label: 'Other' },
];

export function AccountEditModal({ account, open, onClose, onUpdated }: { account: Account; open: boolean; onClose: () => void; onUpdated: () => void }) {
  const [name, setName] = useState(account.name);
  const [accountType, setAccountType] = useState(account.accountType);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setName(account.name); setAccountType(account.accountType); }, [account]);
  if (!open) return null;
  const dirty = name.trim() !== account.name || accountType !== account.accountType;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!dirty || busy) return;
    setBusy(true); setError('');
    try { await updateAccountApi(account.id, { name: name.trim() || undefined, accountType: accountType !== account.accountType ? accountType : undefined }); onUpdated(); onClose(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save account.'); }
    finally { setBusy(false); }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="edit-account-title" className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 shadow-xl"><header className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4"><h2 id="edit-account-title" className="font-semibold text-slate-900 dark:text-slate-100">Edit account</h2><button type="button" aria-label="Close" onClick={onClose} className="text-slate-500"><X size={18}/></button></header><form onSubmit={submit} className="space-y-4 p-5"><div><label htmlFor="edit-account-name" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Name</label><input id="edit-account-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"/></div><div><label htmlFor="edit-account-type" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Type</label><select id="edit-account-type" value={accountType} onChange={(event) => setAccountType(event.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">{TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></div><p className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">Currency is fixed because changing it would alter the meaning of past transactions.</p>{error && <p role="alert" className="flex items-center gap-2 text-sm text-red-700"><AlertCircle size={15}/>{error}</p>}<div className="flex gap-2"><button type="button" onClick={onClose} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 py-2 text-sm text-slate-700 dark:text-slate-300">Cancel</button><button type="submit" disabled={!dirty || busy} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin"/>}Save</button></div></form></section></div>;
}
