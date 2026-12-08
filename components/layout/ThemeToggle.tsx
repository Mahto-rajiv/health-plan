'use client';

import { useEffect, useRef } from 'react';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import { cn } from '@/lib/utils';

const OPTIONS: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** Three-way theme switch. `compact` hides the text labels (mobile top bar). */
export function ThemeToggle({ compact, className }: { compact?: boolean; className?: string }) {
  const { choice, setChoice } = useTheme();
  // Glide only for user changes: the first paint (and the stored theme resolving
  // right after hydration) snaps into place instead of sliding on every load.
  const pill = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (pill.current) pill.current.style.transition = 'transform var(--dur-slow) var(--ease-out)';
      }),
    );
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn('relative inline-grid grid-cols-3 items-center rounded-full border border-line bg-surface-2 p-0.5', !compact && 'w-full', className)}
    >
      <span
        ref={pill}
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-solid shadow-[var(--shadow-sm)] will-change-transform"
        style={{
          transform: `translate3d(${Math.max(0, OPTIONS.findIndex((o) => o.value === choice)) * 100}%, 0, 0)`,
          opacity: choice ? 1 : 0,
        }}
      />
      {OPTIONS.map((o) => {
        const active = choice === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={compact ? `${o.label} theme` : undefined}
            title={`${o.label} theme`}
            onClick={() => setChoice(o.value)}
            className={cn(
              't-ui press relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold',
              compact ? 'size-8' : 'h-8 px-2',
              active ? 'text-on-solid' : 'text-muted hover:text-ink',
            )}
          >
            <o.icon size={14} aria-hidden />
            {!compact && o.label}
          </button>
        );
      })}
    </div>
  );
}
