'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { authResetPassword } from '@/lib/auth-client';

function ResetForm() {
  const token = useSearchParams().get('token');
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const strong = password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !strong || password !== confirm || busy) return;
    setBusy(true); setError('');
    try { await authResetPassword({ token, newPassword: password }); setDone(true); window.setTimeout(() => router.push('/login'), 1200); }
    catch (reason) { setError(reason instanceof ApiError && reason.code === 'INVALID_TOKEN' ? 'This reset link is invalid or expired.' : reason instanceof Error ? reason.message : 'Could not reset password.'); setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-4"><section className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
    {done ? <div className="py-3 text-center"><CheckCircle2 size={32} className="mx-auto mb-3 text-green-600"/><h1 className="font-semibold text-slate-900 dark:text-slate-100">Password updated</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Taking you to login…</p></div> : <><h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Choose a new password</h1><p className="mb-5 mt-1 text-sm text-slate-500 dark:text-slate-400">Use at least 8 characters, including a letter and a number.</p><form onSubmit={submit} className="space-y-4"><div><label htmlFor="new-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">New password</label><input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"/></div><div><label htmlFor="confirm-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"/>{confirm && confirm !== password && <p className="mt-1 text-xs text-red-600">Passwords don’t match.</p>}</div>{(!token || error) && <p role="alert" className="flex items-center gap-2 text-sm text-red-700"><AlertCircle size={15}/>{error || 'Missing reset token.'}</p>}<button disabled={!token || !strong || password !== confirm || busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white disabled:opacity-50">{busy && <Loader2 size={15} className="animate-spin"/>}Reset password</button></form><Link href="/login" className="mt-4 inline-block text-sm text-blue-600">Back to login</Link></>}
  </section></main>;
}

export default function ResetPasswordPage() { return <Suspense fallback={<main className="flex min-h-screen items-center justify-center">Loading…</main>}><ResetForm/></Suspense>; }
