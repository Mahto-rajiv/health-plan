import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Native <details>: accessible, zero JS, works in server components. */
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
  return (
    <details
      className={cn('group rounded-2xl border border-line/80 bg-surface transition-shadow open:shadow-[var(--shadow-card)]', className)}
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2">
        <span className="min-w-0">{summary}</span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 ring-1 ring-line transition-colors group-open:bg-accent-soft group-open:text-accent">
          <ChevronDown size={15} className="disclosure-icon transition-transform duration-300" aria-hidden />
        </span>
      </summary>
      <div className="border-t border-line/80 px-4 py-4 text-sm text-ink-2">{children}</div>
    </details>
  );
}
