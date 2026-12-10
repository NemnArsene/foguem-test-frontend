import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'warning' | 'success' | 'danger' | 'neutral';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-slate-900 text-white',
  warning: 'bg-amber-100 text-amber-800 border border-amber-200',
  success: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  danger: 'bg-red-100 text-red-800 border border-red-200',
  neutral: 'bg-slate-100 text-slate-700 border border-slate-200',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
