'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Accessible disclosure with a smooth open/close (grid-rows 0fr -> 1fr) and a
 * rotating chevron. Content is `inert` while closed so it can't be tabbed to.
 * Always expanded in print.
 */
export function Disclosure({
  summary,
  children,
  defaultOpen,
  className,
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const id = useId();
  return (
    <div className={cn('group rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-xs)]', open && 'shadow-[var(--shadow-card)]', className)} data-open={open}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="t-ui flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-semibold text-ink hover:bg-surface-2"
      >
        <span className="min-w-0">{summary}</span>
        <span
          className={cn(
            't-ui flex size-7 shrink-0 items-center justify-center rounded-full ring-1 ring-line',
            open ? 'bg-accent-soft text-accent' : 'bg-surface-2',
          )}
        >
          <ChevronDown
            size={15}
            aria-hidden
            className="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)]"
            style={{ transform: open ? 'rotate(180deg)' : undefined }}
          />
        </span>
      </button>
      <div id={id} role="region" className="disclosure-panel" data-open={open} inert={!open}>
        <div>
          <div className="border-t border-line/80 px-4 py-4 text-sm text-ink-2">{children}</div>
        </div>
      </div>
    </div>
  );
}
