import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const tones = {
  info: { cls: 'border-info-line/80 bg-linear-to-br from-info-soft to-surface', Icon: Info, icon: 'bg-info/12 text-info' },
  caution: { cls: 'border-caution-line/80 bg-linear-to-br from-caution-soft to-surface', Icon: AlertTriangle, icon: 'bg-caution/12 text-caution' },
  good: { cls: 'border-good-line/80 bg-linear-to-br from-good-soft to-surface', Icon: CheckCircle2, icon: 'bg-good/12 text-good' },
} as const;

export function Callout({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <div className={cn('flex gap-3 rounded-2xl border p-4 text-sm text-ink shadow-[var(--shadow-xs)]', t.cls, className)}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-xl', t.icon)}>
        <t.Icon size={16} aria-hidden />
      </span>
      <div className="min-w-0 space-y-1 pt-0.5">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="leading-relaxed [&_a]:underline">{children}</div>}
      </div>
    </div>
  );
}
