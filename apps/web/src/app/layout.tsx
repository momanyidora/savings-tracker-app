import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { ThemeProvider } from '@/components/ThemeProvider';

export const metadata: Metadata = {
  title: 'SaveMate — Save with purpose',
  description: 'Track your savings goals in multiple currencies.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'SaveMate' },
  icons: { icon: '/icons/savemate.svg', apple: '/icons/savemate.svg' },
};

export const viewport: Viewport = { themeColor: '#2563EB', width: 'device-width', initialScale: 1, maximumScale: 5, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try { const t = localStorage.getItem('savemate-theme') || 'system'; const mq = window.matchMedia('(prefers-color-scheme: dark)').matches; if (t === 'dark' || (t === 'system' && mq)) document.documentElement.classList.add('dark'); } catch {}` }} /></head><body className="bg-surface font-sans dark:bg-slate-950"><ServiceWorkerRegistrar /><ThemeProvider><AuthProvider>{children}</AuthProvider></ThemeProvider></body></html>;
}
