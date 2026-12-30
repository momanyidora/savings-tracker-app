'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { authChangePassword, authUpdatePreferences } from '@/lib/auth-client';
import { ApiError } from '@/lib/api';
import { ThemeToggle } from '@/components/ThemeToggle';
import { RemindersSection } from '@/components/settings/RemindersSection';

const currencies = ['USD', 'EUR', 'GBP', 'KES', 'UGX', 'TZS', 'ZAR', 'NGN', 'INR', 'JPY'];
type Message = { type: 'ok' | 'err'; text: string } | null;

export default function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const [displayCurrency, setDisplayCurrency] = useState(user?.displayCurrency ?? 'USD');
  const [prefBusy, setPrefBusy] = useState(false);
  const [prefMessage, setPrefMessage] = useState<Message>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<Message>(null);

  if (!user) return null;
  async function savePreferences() {
    setPrefBusy(true); setPrefMessage(null);
    try { await authUpdatePreferences({ displayCurrency }); await refresh(); setPrefMessage({ type: 'ok', text: 'Preferences saved.' }); }
    catch (reason) { setPrefMessage({ type: 'err', text: reason instanceof Error ? reason.message : 'Could not save preferences.' }); }
    finally { setPrefBusy(false); }
  }
  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordBusy(true); setPasswordMessage(null);
    try {
      await authChangePassword({ currentPassword, newPassword });
      setPasswordMessage({ type: 'ok', text: 'Password changed. Signing you out…' });
      setCurrentPassword(''); setNewPassword('');
      window.setTimeout(() => void logout(), 1200);
    } catch (reason) {
      const code = reason instanceof ApiError ? reason.code : undefined;
      setPasswordMessage({ type: 'err', text: code === 'INVALID_PASSWORD' ? 'Current password is incorrect.' : code === 'VALIDATION' ? 'New password must be 8+ characters and include a letter and a number.' : reason instanceof Error ? reason.message : 'Could not change password.' });
    } finally { setPasswordBusy(false); }
  }
  const message = (value: Exclude<Message, null>) => <div role={value.type === 'err' ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${value.type === 'ok' ? 'border-green-200 bg-green-50 text-green-700' : 'border-red-200 bg-red-50 text-red-700'}`}>{value.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}{value.text}</div>;

  return <div className="mx-auto max-w-2xl space-y-6 p-6 lg:p-8">
    <header><h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Settings</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Profile, preferences and security.</p></header>
    <section className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div><h2 className="font-semibold text-slate-900 dark:text-slate-100">Appearance</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Choose light, dark, or follow your device.</p></div><ThemeToggle /></section>
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><h2 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">Profile</h2><dl className="space-y-2 text-sm"><div className="flex justify-between gap-4"><dt className="text-slate-500 dark:text-slate-400">Email</dt><dd className="text-slate-900 dark:text-slate-100">{user.email}</dd></div><div className="flex justify-between gap-4"><dt className="text-slate-500 dark:text-slate-400">Member since</dt><dd className="text-slate-900 dark:text-slate-100">{new Date(user.createdAt).toLocaleDateString()}</dd></div></dl></section>
    <section className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><h2 className="font-semibold text-slate-900 dark:text-slate-100">Preferences</h2><div><label htmlFor="display-currency" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Display currency</label><select id="display-currency" value={displayCurrency} onChange={(event) => setDisplayCurrency(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100">{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Used for dashboard totals. Each account keeps its own currency.</p></div>{prefMessage && message(prefMessage)}<button type="button" onClick={() => void savePreferences()} disabled={prefBusy || displayCurrency === user.displayCurrency} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">{prefBusy && <Loader2 size={14} className="animate-spin" />}Save preferences</button></section>
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><h2 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">Change password</h2><form onSubmit={savePassword} className="space-y-3"><div><label htmlFor="current-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Current password</label><input id="current-password" required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" /></div><div><label htmlFor="new-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">New password</label><input id="new-password" required type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" /><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">8+ characters, with a letter and a number.</p></div>{passwordMessage && message(passwordMessage)}<button type="submit" disabled={passwordBusy || !currentPassword || newPassword.length < 8} className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">{passwordBusy && <Loader2 size={14} className="animate-spin" />}Change password</button></form></section>
    <RemindersSection />
    <section className="rounded-xl border border-red-200 bg-white dark:bg-slate-900 p-5"><h2 className="mb-1 font-semibold text-red-700">Sign out</h2><p className="mb-3 text-sm text-slate-500 dark:text-slate-400">End your session on this device.</p><button type="button" onClick={() => void logout()} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">Log out</button></section>
  </div>;
}
