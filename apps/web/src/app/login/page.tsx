'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { authLogin } from '@/lib/auth-client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSubmit = email.includes('@') && password.length > 0 && !busy;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try {
      await authLogin({ email, password });
      await refresh();
      const requested = searchParams.get('next');
      router.push(requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/dashboard');
    } catch { setError('Invalid email or password.'); setBusy(false); }
  }
  return <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
    <h1 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">Welcome back</h1><p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Log in to your SaveMate account.</p>
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Email</label><input id="login-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100" /></div>
      <div><label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Password</label><input id="login-password" required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100" /></div>
      <div className="-mt-2 text-right"><Link href="/forgot-password" className="text-xs text-blue-600 hover:underline">Forgot password?</Link></div>
      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"><AlertCircle size={14} className="mt-0.5 shrink-0" />{error}</div>}
      <button type="submit" disabled={!canSubmit} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />}Log in</button>
    </form>
    <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">Don&apos;t have an account? <Link href="/register" className="text-blue-600 hover:underline">Sign up</Link></p>
  </section>;
}

export default function LoginPage() {
  return <main className="flex min-h-screen items-center justify-center bg-surface dark:bg-slate-950 p-4"><div className="w-full max-w-sm">
    <div className="mb-8 text-center"><Link href="/" className="text-2xl font-bold text-navy">SaveMate</Link><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your money. Your goals. Your progress.</p></div>
    <Suspense fallback={<div className="text-center text-sm text-slate-500 dark:text-slate-400">Loading…</div>}><LoginForm /></Suspense>
  </div></main>;
}
