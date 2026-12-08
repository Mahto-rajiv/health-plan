'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import { NAV, SECTION_TILE, isActive } from './nav';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';

function Logo({ inverted }: { inverted?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Health Plan — today">
      <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-accent to-brand-800 text-white shadow-[var(--shadow-glow)] transition-transform group-hover:scale-105">
        <HeartPulse size={19} strokeWidth={2.4} aria-hidden />
      </span>
      <span className="leading-tight">
        <span className={cn('font-display block text-[15px] font-bold', inverted ? 'text-white' : 'text-ink')}>Health Plan</span>
        <span className={cn('block text-[11px] font-medium', inverted ? 'text-white/60' : 'text-muted')}>Strength · Food · Recovery</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh">
      <a href="#main" className="print:hidden sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>

      {/* Desktop / laptop sidebar */}
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-64 print:!hidden flex-col rounded-3xl border border-line/70 bg-surface/85 shadow-[var(--shadow-card)] backdrop-blur-xl lg:flex" aria-label="Sidebar navigation">
        <div className="px-5 pb-4 pt-5">
          <Logo />
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/80">Menu</p>
          <ul className="space-y-1">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-all',
                      active ? 'bg-solid text-on-solid shadow-[var(--shadow-lift)]' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-8 items-center justify-center rounded-xl transition-colors',
                        active ? 'bg-on-solid/12 text-lime dark:bg-night dark:text-lime' : SECTION_TILE[item.section],
                      )}
                    >
                      <item.icon size={17} aria-hidden />
                    </span>
                    {item.label}
                    {active && <span className="ml-auto size-1.5 rounded-full bg-lime dark:bg-night" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="px-3 pb-1">
          <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/80">Theme</p>
          <ThemeToggle />
        </div>
        <div className="m-3 rounded-2xl bg-linear-to-br from-brand-900 to-brand-800 p-4 text-white ring-1 ring-white/5">
          <ShieldCheck size={18} className="text-lime" aria-hidden />
          <p className="mt-2 text-xs leading-relaxed text-white/75">Educational guidance, not medical advice.</p>
        </div>
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="print:hidden sticky top-0 z-30 flex h-16 items-center border-b border-line/60 bg-canvas/80 px-4 backdrop-blur-xl sm:px-6 lg:hidden">
        <Logo />
        <ThemeToggle compact className="ml-auto" />
      </header>

      <main id="main" className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-12 lg:pl-[17.5rem] print:p-0">
        <div className="animate-rise mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">{children}</div>
        <p className="px-4 pb-4 text-center text-xs text-muted lg:hidden print:hidden">Educational guidance, not medical advice.</p>
      </main>

      {/* Mobile / tablet bottom navigation: a floating pill */}
      <nav aria-label="Main" className="print:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-6 gap-0.5 rounded-[1.6rem] border border-white/10 bg-night/95 p-1.5 dark:bg-surface/90 dark:border-line shadow-[0_18px_40px_-12px_rgb(11_26_23/0.55)] backdrop-blur-xl">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-14 flex-col items-center justify-center gap-1 rounded-[1.2rem] text-[10px] font-semibold tracking-tight max-[359px]:text-[9px] transition-all',
                    active ? 'bg-lime text-night' : 'text-white/60 hover:text-white dark:text-muted dark:hover:text-ink',
                  )}
                >
                  <item.icon size={20} strokeWidth={active ? 2.4 : 2} aria-hidden />
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
