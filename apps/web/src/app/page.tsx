import Link from 'next/link';

export default function Home() {
  return <main className="min-h-screen bg-surface dark:bg-slate-950">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link href="/" className="text-xl font-bold text-navy">SaveMate</Link>
      <div className="flex gap-3"><Link href="/login" className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100">Log in</Link><Link href="/register" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Get Started</Link></div>
    </header>
    <section className="mx-auto max-w-3xl px-6 pb-24 pt-16 text-center">
      <h1 className="text-5xl font-bold leading-tight text-navy">Save with purpose.</h1>
      <p className="mt-4 text-xl text-slate-600 dark:text-slate-300">Track your savings goals in multiple currencies — free, private, and always yours.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-8"><Link href="/register" className="rounded-lg bg-primary px-6 py-3 font-medium text-white hover:bg-blue-700">Start saving free</Link><Link href="/login" className="rounded-lg border border-slate-300 px-6 py-3 font-medium hover:bg-white dark:bg-slate-900">I have an account</Link></div>
    </section>
  </main>;
}
