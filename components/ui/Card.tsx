import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
  as: Tag = 'section',
  interactive,
  ...rest
}: { children: React.ReactNode; className?: string; as?: 'section' | 'div' | 'article'; /** Floats up on hover (use for clickable cards). */ interactive?: boolean } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn(
        'min-w-0 rounded-[var(--radius-card)] border border-line/70 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6',
        interactive && 'lift cursor-pointer',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
  icon,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 sm:mb-5', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-accent-soft to-surface-2 text-accent ring-1 ring-accent/15">
            {icon}
          </span>
        )}
        <div className="min-w-0 pt-0.5">
          <h2 className="text-base font-bold leading-snug tracking-tight text-ink sm:text-[17px]">{title}</h2>
          {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
