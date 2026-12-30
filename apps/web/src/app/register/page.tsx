'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { authRegister } from '@/lib/auth-client';
import { ApiError } from '@/lib/api';

const currencies = [
  ['USD', 'US Dollar'], ['EUR', 'Euro'], ['GBP', 'British Pound'], ['KES', 'Kenyan Shilling'],
  ['UGX', 'Ugandan Shilling'], ['TZS', 'Tanzanian Shilling'], ['ZAR', 'South African Rand'],
  ['NGN', 'Nigerian Naira'], ['INR', 'Indian Rupee'], ['JPY', 'Japanese Yen'],
];

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayCurrency, setDisplayCurrency] = useState('USD');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSubmit = email.includes('@') && password.length >= 8 && /[a-z]/i.test(password) && /\d/.test(password) && !busy;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try { await authRegister({ email, password, displayCurrency }); await refresh(); router.push('/dashboard'); }
    catch (reason) {
      const code = reason instanceof ApiError ? reason.code : undefined;
      setError(code === 'EMAIL_TAKEN' ? 'That email is already registered.' : code === 'UNKNOWN_CURRENCY' ? 'That currency is not supported.' : code === 'VALIDATION' ? 'Please check your inputs.' : reason instanceof Error ? reason.message : 'Could not create your account.');
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-surface dark:bg-slate-950 p-4">
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center"><Link href="/" className="text-2xl font-bold text-navy">SaveMate</Link><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Save with purpose.</p></div>
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h1 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">Create your account</h1><p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Free. Private. No card required.</p>
        <form onSubmit={submit} className="space-y-4">
          <div><label htmlFor="register-email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Email</label><input id="register-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100" /></div>
          <div><label htmlFor="register-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Password</label><input id="register-password" required type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100" /><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Must include a letter and a number.</p></div>
          <div><label htmlFor="register-currency" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Display currency</label><select id="register-currency" value={displayCurrency} onChange={(event) => setDisplayCurrency(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100">{currencies.map(([code, name]) => <option key={code} value={code}>{code} — {name}</option>)}</select></div>
          {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"><AlertCircle size={14} className="mt-0.5 shrink-0" />{error}</div>}
          <button type="submit" disabled={!canSubmit} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />}Create account</button>
        </form>
        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">Already have an account? <Link href="/login" className="text-blue-600 hover:underline">Log in</Link></p>
      </section>
    </div>
  </main>;
}
