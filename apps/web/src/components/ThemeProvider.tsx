'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
export type Theme = 'light' | 'dark' | 'system';
interface ThemeState { theme: Theme; resolved: 'light' | 'dark'; setTheme: (theme: Theme) => void; }
const ThemeContext = createContext<ThemeState>({ theme: 'system', resolved: 'light', setTheme: () => undefined });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system');
  const [resolved, setResolved] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const stored = localStorage.getItem('savemate-theme');
    if (stored === 'light' || stored === 'dark' || stored === 'system') setThemeState(stored);
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const next = theme === 'dark' || (theme === 'system' && media.matches) ? 'dark' : 'light';
      setResolved(next);
      document.documentElement.classList.toggle('dark', next === 'dark');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  const setTheme = useCallback((next: Theme) => { setThemeState(next); localStorage.setItem('savemate-theme', next); }, []);
  return <ThemeContext.Provider value={{ theme, resolved, setTheme }}>{children}</ThemeContext.Provider>;
}
export function useTheme() { return useContext(ThemeContext); }
