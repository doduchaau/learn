import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'accent' | 'neutral' | 'warn' | 'good' | 'bad' | 'info';

const TONE: Record<BadgeTone, string> = {
  accent: 'bg-accent-soft text-accent border border-transparent',
  neutral: 'surface-3 text-soft border border-line',
  warn: 'tone-warn border',
  good: 'tone-good border',
  bad: 'tone-bad border',
  info: 'tone-info border',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
