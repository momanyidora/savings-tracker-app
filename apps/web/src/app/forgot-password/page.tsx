'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { authForgotPassword } from '@/lib/auth-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await authForgotPassword(email); } catch { /* Keep the response generic to prevent account discovery. */ }
    finally { setSent(true); setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-4"><section className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
    <Link href="/login" className="mb-5 inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300"><ArrowLeft size={15}/>Back to login</Link>
    {sent ? <div className="py-3 text-center"><CheckCircle2 size={32} className="mx-auto mb-3 text-green-600"/><h1 className="font-semibold text-slate-900 dark:text-slate-100">Check your inbox</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">If that address is registered, a reset link is on its way. In development, check the API logs.</p></div> : <><h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Reset your password</h1><p className="mb-5 mt-1 text-sm text-slate-500 dark:text-slate-400">Enter your email and we’ll send a reset link.</p><form onSubmit={submit} className="space-y-4"><div><label htmlFor="forgot-email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label><input id="forgot-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"/></div><button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white disabled:opacity-50">{busy && <Loader2 size={15} className="animate-spin"/>}Send reset link</button></form></>}
  </section></main>;
}
