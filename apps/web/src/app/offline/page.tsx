import Link from 'next/link';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-6"><div className="max-w-sm text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100"><WifiOff size={28} className="text-amber-600"/></div><h1 className="mb-2 text-xl font-semibold text-slate-900 dark:text-slate-100">You’re offline</h1><p className="mb-6 text-sm text-slate-600 dark:text-slate-300">SaveMate needs a connection to load account data and record transactions.</p><Link href="/dashboard" className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white">Try dashboard</Link></div></main>;
}
