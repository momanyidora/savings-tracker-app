'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { Theme, useTheme } from './ThemeProvider';
const options: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun }, { value: 'dark', label: 'Dark', icon: Moon }, { value: 'system', label: 'System', icon: Monitor },
];
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return <div role="group" aria-label="Color theme" className="inline-flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
    {options.map(({ value, label, icon: Icon }) => <button type="button" key={value} aria-pressed={theme === value} onClick={() => setTheme(value)}
      className={`flex items-center gap-1 px-2.5 py-1.5 text-xs ${theme === value ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}><Icon size={12}/>{label}</button>)}
  </div>;
}
