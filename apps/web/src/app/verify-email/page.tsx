'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

function VerifyInner() {
  const params = useSearchParams();
  const { refresh } = useAuth();
  const token = params.get('token');
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading');
  useEffect(() => {
    if (!token) { setState('err'); return; }
    let active = true;
    apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(async () => { await refresh(); if (active) setState('ok'); })
      .catch(() => { if (active) setState('err'); });
    return () => { active = false; };
  }, [token, refresh]);
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-6"><section className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
    {state === 'loading' && <Loader2 size={32} className="mx-auto animate-spin text-blue-500"/>}
    {state === 'ok' && <><CheckCircle2 size={32} className="mx-auto mb-3 text-green-600"/><h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Email verified</h1><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">You’re all set.</p><Link href="/dashboard" className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Go to dashboard</Link></>}
    {state === 'err' && <><AlertCircle size={32} className="mx-auto mb-3 text-red-600"/><h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Invalid or expired link</h1><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Please request a new verification email.</p><Link href="/login" className="mt-4 inline-block text-sm text-blue-600">Back to login</Link></>}
  </section></main>;
}
export default function VerifyEmailPage() { return <Suspense fallback={<main className="flex min-h-screen items-center justify-center">Loading…</main>}><VerifyInner/></Suspense>; }
