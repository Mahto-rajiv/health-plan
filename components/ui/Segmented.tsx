'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  hint?: React.ReactNode;
}

/**
 * Accessible tab list. Scrolls horizontally on small screens instead of
 * wrapping or overflowing. Arrow keys move between options.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  size = 'md',
  stretch,
  wrap,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
  stretch?: boolean;
  /** Two per row on phones, one row from sm up. For option sets too wide to fit 320 px. */
  wrap?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const idx = options.findIndex((o) => o.value === value);
    const next = options[(idx + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length];
    onChange(next.value);
    const btn = ref.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`);
    btn?.focus();
  };
  return (
    <div className={cn('scroll-x -mx-4 -my-2 px-4 py-2 sm:mx-0 sm:px-0', className)}>
      <div
        ref={ref}
        role="tablist"
        aria-label={label}
        onKeyDown={onKey}
        className={cn('inline-flex min-w-full gap-1 rounded-2xl border border-line/70 bg-surface/80 p-1 shadow-[var(--shadow-card)] backdrop-blur sm:min-w-0', stretch && 'flex w-full', wrap && 'grid w-full grid-cols-2 sm:grid-cols-4')}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              data-value={o.value}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(o.value)}
              className={cn(
                'flex shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-all duration-200',
                size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
                stretch && 'flex-1',
                active ? 'bg-solid text-on-solid shadow-[var(--shadow-lift)]' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )}
            >
              <span>{o.label}</span>
              {o.hint && <span className={cn('text-[11px] font-normal', active ? 'text-on-solid/70' : 'text-muted/70')}>{o.hint}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
