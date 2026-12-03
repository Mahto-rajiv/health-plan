import Link from 'next/link';
import { cn } from '@/lib/utils';

const variants = {
  primary:
    'bg-linear-to-br from-accent to-accent-strong text-on-accent shadow-[var(--shadow-glow)] hover:-translate-y-px hover:brightness-110 active:translate-y-0',
  secondary: 'border border-line-strong bg-surface text-ink shadow-sm hover:-translate-y-px hover:border-ink/25 hover:shadow-[var(--shadow-card)]',
  ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  danger: 'border border-alert-line bg-surface text-alert hover:bg-alert-soft',
} as const;

const sizes = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2',
} as const;

type Common = { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string };

const base =
  'inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50';

export function Button({ variant = 'primary', size = 'md', className, ...props }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  className,
  href,
  children,
}: Common & { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)}>
      {children}
    </Link>
  );
}
