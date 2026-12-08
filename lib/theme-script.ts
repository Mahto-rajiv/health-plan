// Server-safe: imported by app/layout.tsx, so no 'use client' here.

/** localStorage key. The only thing the app stores in localStorage. */
export const THEME_KEY = 'hp:theme';

/**
 * Runs inline in <head> before first paint so the page never flashes the wrong
 * theme. Keep it dependency-free and in sync with `apply()` in lib/theme.ts.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var c=localStorage.getItem('${THEME_KEY}');var d=c==='dark'||((!c||c==='system')&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
