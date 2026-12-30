'use client';

import { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

export function ServiceWorkerRegistrar() {
  const [offline, setOffline] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => console.error('Service worker registration failed:', error));
  }, []);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as InstallPromptEvent;
      setInstallPrompt(promptEvent);
      if (!localStorage.getItem('savemate-install-dismissed')) setShowInstallBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') { setInstallPrompt(null); setShowInstallBanner(false); }
  }

  function dismiss() {
    setShowInstallBanner(false);
    localStorage.setItem('savemate-install-dismissed', 'true');
  }

  return <>
    {offline && <div role="status" className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-xs font-medium text-white"><WifiOff size={14}/>You’re offline. You can’t record transactions until connection returns.</div>}
    {showInstallBanner && installPrompt && <div className="fixed inset-x-4 bottom-4 z-[90] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 p-4 text-white shadow-2xl lg:ml-64 lg:mr-0"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600"><Download size={18}/></div><div className="min-w-0 flex-1"><p className="text-sm font-medium">Install SaveMate</p><p className="text-xs text-slate-300">Quick access from your home screen.</p></div><button onClick={() => void install()} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium">Install</button><button onClick={dismiss} aria-label="Dismiss install prompt" className="rounded-lg p-1.5 text-slate-400 hover:text-white"><X size={16}/></button></div>}
  </>;
}
