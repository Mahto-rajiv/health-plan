import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Glow colour behind the page icon, per section (static strings so Tailwind keeps them). */
const ICON_TONE = {
  accent: 'bg-lime text-night',
  train: 'bg-train text-white dark:text-night',
  meal: 'bg-meal text-night',
  nutri: 'bg-nutri text-white dark:text-night',
  rest: 'bg-rest text-white dark:text-night',
} as const;

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  icon: Icon,
  tone = 'accent',
  children,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof ICON_TONE;
  /** Optional highlight chips shown under the description. */
  children?: React.ReactNode;
}) {
  return (
    <header className="hero-surface fade-in mb-6 rounded-[var(--radius-xl)] px-5 py-6 shadow-[var(--shadow-lift)] sm:mb-8 sm:px-8 sm:py-9 print:hidden">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            {Icon && (
              <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-lg ring-1 ring-white/20 sm:size-12', ICON_TONE[tone])}>
                <Icon size={22} strokeWidth={2.2} aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              {eyebrow && <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">{eyebrow}</div>}
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[2rem] sm:leading-tight">{title}</h1>
            </div>
          </div>
          {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-[15px]">{description}</p>}
          {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
