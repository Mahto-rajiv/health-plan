'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  hint?: React.ReactNode;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Accessible tab list with a sliding pill indicator. Scrolls horizontally on
 * small screens instead of wrapping or overflowing. Arrow keys move between options.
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
  const [box, setBox] = useState<Box | null>(null);
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const root = ref.current;
    const btn = root?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!btn) return;
    setBox((prev) => {
      const next = { x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight };
      return prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next;
    });
  }, []);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure, value, options.length, size, stretch, wrap]);

  useEffect(() => {
    // Enable the glide only after the first measurement, so it doesn't fly in on mount.
    const id = requestAnimationFrame(() => setReady(true));
    const root = ref.current;
    if (!root || typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(id);
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [measure]);

  // Keep the selected option visible in the horizontal scroller.
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [value]);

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
        className={cn(
          'relative inline-flex min-w-full gap-1 rounded-2xl border border-line/70 bg-surface p-1 shadow-[var(--shadow-card)] sm:min-w-0',
          stretch && 'flex w-full',
          wrap && 'grid w-full grid-cols-2 sm:grid-cols-4',
        )}
      >
        {box && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 rounded-xl bg-solid shadow-[var(--shadow-lift)] will-change-transform"
            style={{
              width: box.w,
              height: box.h,
              transform: `translate3d(${box.x}px, ${box.y}px, 0)`,
              transition: ready
                ? 'transform var(--dur-slow) var(--ease-out), width var(--dur-slow) var(--ease-out), height var(--dur-slow) var(--ease-out)'
                : 'none',
            }}
          />
        )}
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
                't-ui press relative z-10 flex shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-xl font-semibold',
                size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
                stretch && 'flex-1',
                active ? 'text-on-solid' : 'text-muted hover:bg-surface-2 hover:text-ink',
                active && !box && 'bg-solid',
              )}
            >
              <span>{o.label}</span>
              {o.hint && <span className={cn('t-ui text-[11px] font-normal', active ? 'text-on-solid/70' : 'text-muted/70')}>{o.hint}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
