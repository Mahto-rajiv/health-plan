'use client';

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
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn('inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-2 p-0.5', !compact && 'w-full', className)}
    >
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
              'inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all',
              compact ? 'size-8' : 'h-8 flex-1 px-2',
              active ? 'bg-solid text-on-solid shadow-[var(--shadow-card)]' : 'text-muted hover:text-ink',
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
