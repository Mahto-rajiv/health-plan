import { cn } from '@/lib/utils';

const tones = {
  neutral: 'bg-surface-2 text-ink-2 ring-1 ring-line',
  accent: 'bg-accent-soft text-accent-strong ring-1 ring-accent/15',
  good: 'bg-good-soft text-good ring-1 ring-good-line/70',
  caution: 'bg-caution-soft text-caution ring-1 ring-caution-line/70',
  alert: 'bg-alert-soft text-alert ring-1 ring-alert-line/70',
  info: 'bg-info-soft text-info ring-1 ring-info-line/70',
  outline: 'bg-surface/70 text-ink-2 ring-1 ring-line-strong',
  glass: 'bg-white/14 text-white ring-1 ring-white/20',
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({ children, tone = 'neutral', className }: { children: React.ReactNode; tone?: BadgeTone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 tracking-[0.005em]', tones[tone], className)}>
      {children}
    </span>
  );
}
