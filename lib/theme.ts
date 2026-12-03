'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'system';

import { THEME_KEY } from './theme-script';

export { THEME_KEY };

const listeners = new Set<() => void>();
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function read(): ThemeChoice {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function apply(choice: ThemeChoice, animate: boolean) {
  const root = document.documentElement;
  const dark = choice === 'dark' || (choice === 'system' && media().matches);
  if (animate) {
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 350);
  }
  root.classList.toggle('dark', dark);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onMedia = () => {
    if (read() === 'system') apply('system', true);
    listener();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY) {
      apply(read(), true);
      listener();
    }
  };
  const mq = media();
  mq.addEventListener('change', onMedia);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener('change', onMedia);
    window.removeEventListener('storage', onStorage);
  };
}

/** Current choice (`null` during SSR / before hydration) and a setter. */
export function useTheme() {
  const choice = useSyncExternalStore<ThemeChoice | null>(subscribe, read, () => null);
  const setChoice = useCallback((next: ThemeChoice) => {
    try {
      if (next === 'system') window.localStorage.removeItem(THEME_KEY);
      else window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode: still switch for this page view */
    }
    apply(next, true);
    for (const l of listeners) l();
  }, []);
  return { choice, setChoice };
}
