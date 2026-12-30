'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, BarChart3, LayoutDashboard, Loader2, LogOut, MailCheck, Plus, Settings, Target, Wallet } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { authResendVerification } from '@/lib/auth-client';

const links = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/accounts', label: 'Accounts', icon: Wallet },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [resending, setResending] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');
  async function resendVerification() {
    if (resending) return;
    setResending(true); setVerificationMessage('');
    try { const result = await authResendVerification(); setVerificationMessage(result.message); }
    catch { setVerificationMessage('Could not send the email. Please try again.'); }
    finally { setResending(false); }
  }
  return <div className="flex min-h-screen bg-surface dark:bg-slate-950">
    <aside className="hidden w-60 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:flex">
      <div className="border-b border-slate-100 dark:border-slate-800 p-5"><Link href="/dashboard" className="text-xl font-bold text-slate-900 dark:text-slate-100">SaveMate</Link><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Save with purpose.</p></div>
      <nav className="flex-1 space-y-1 p-3">{links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><Icon size={16} />{label}</Link>;
      })}
        <div className="px-3 pt-3"><Link href="/transactions/new?type=deposit" className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-blue-700"><Plus size={14} />Add Money</Link></div>
      </nav>
      <div className="border-t border-slate-100 dark:border-slate-800 p-3"><div className="truncate px-2 text-xs text-slate-500 dark:text-slate-400">{user?.email}</div><button type="button" onClick={() => void logout()} className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"><LogOut size={14} />Log out</button></div>
    </aside>
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="hidden items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-3 lg:flex"><div className="text-sm text-slate-500 dark:text-slate-400">{user?.displayCurrency} display currency</div><div className="flex items-center gap-3"><ThemeToggle /><NotificationBell /><span className="text-sm text-slate-700 dark:text-slate-200">{user?.email}</span></div></header>
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 lg:hidden"><span className="text-sm font-medium text-slate-700 dark:text-slate-200">{user?.displayCurrency} display currency</span><div className="flex items-center gap-2"><ThemeToggle /><NotificationBell /></div></header>
      {user && !user.emailVerifiedAt && <aside role="status" className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"><span><MailCheck size={16} className="mr-2 inline"/>Verify your email address to help secure your account.{verificationMessage && <span className="ml-2 text-xs">{verificationMessage}</span>}</span><button type="button" onClick={() => void resendVerification()} disabled={resending} className="inline-flex items-center gap-2 rounded-md border border-amber-300 px-3 py-1.5 text-xs font-medium disabled:opacity-60 dark:border-amber-800">{resending && <Loader2 size={13} className="animate-spin"/>}Resend email</button></aside>}
      <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
    </div>
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2 lg:hidden">
      {links.slice(0, 2).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex flex-col items-center text-xs text-slate-600 dark:text-slate-300"><Icon size={20} />{label}</Link>)}
      <Link aria-label="Add money" href="/transactions/new?type=deposit" className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-lg"><Plus size={24} /></Link>
      {links.slice(2, 4).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex flex-col items-center text-xs text-slate-600 dark:text-slate-300"><Icon size={20} />{label}</Link>)}
    </nav>
  </div>;
}
