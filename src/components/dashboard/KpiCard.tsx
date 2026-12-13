'use client';

import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Sparkline } from '@/components/dashboard/Sparkline';
import { cn } from '@/lib/utils';
import { formatDelta } from '@/lib/format';

interface KpiCardProps {
  label: string;
  value: string;
  changePct: number | null;
  icon: LucideIcon;
  series: number[];
  /** First card of the row uses the dark treatment of the reference design. */
  variant?: 'light' | 'dark';
  accent?: string;
}

export function KpiCard({
  label,
  value,
  changePct,
  icon: Icon,
  series,
  variant = 'light',
  accent = '#f95738',
}: KpiCardProps) {
  const dark = variant === 'dark';
  const positive = (changePct ?? 0) > 0;
  const negative = (changePct ?? 0) < 0;

  return (
    <article
      className={cn(
        'flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-md',
        dark
          ? 'border-[#141414] bg-[#141414] text-white'
          : 'border-stone-200/80 bg-white text-neutral-900',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-xl',
            dark ? 'bg-[#f95738]/15 text-[#f95738]' : 'bg-[#f95738]/10 text-[#f95738]',
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="w-24 shrink-0">
          <Sparkline values={series} stroke={dark ? '#fbbf24' : accent} />
        </span>
      </div>

      <div className="mt-5">
        <p className={cn('text-sm font-medium', dark ? 'text-stone-400' : 'text-stone-500')}>
          {label}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
        <p
          className={cn(
            'mt-2 inline-flex items-center gap-1 text-xs font-semibold',
            changePct == null
              ? dark
                ? 'text-stone-400'
                : 'text-stone-400'
              : positive
                ? 'text-emerald-500'
                : negative
                  ? 'text-red-500'
                  : dark
                    ? 'text-stone-400'
                    : 'text-stone-500',
          )}
        >
          {changePct == null ? (
            <Minus className="h-3.5 w-3.5" />
          ) : positive ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : negative ? (
            <ArrowDownRight className="h-3.5 w-3.5" />
          ) : (
            <Minus className="h-3.5 w-3.5" />
          )}
          {changePct == null ? 'No previous data' : `${formatDelta(changePct)}% vs previous period`}
        </p>
      </div>
    </article>
  );
}
