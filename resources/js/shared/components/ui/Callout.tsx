import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { IconAlert, IconCheck, IconInfo, IconSparkles } from './Icons';

export type CalloutTone = 'neutral' | 'accent' | 'good' | 'warn' | 'bad' | 'info';

const TONE: Record<CalloutTone, string> = {
  neutral: 'surface-card border-line text-ink',
  accent: 'border-accent/35 bg-accent-soft/75 text-ink',
  good: 'tone-good',
  warn: 'tone-warn',
  bad: 'tone-bad',
  info: 'tone-info',
};

const DEFAULT_ICON: Record<CalloutTone, ReactNode> = {
  neutral: <IconInfo className="h-4 w-4" />,
  accent: <IconSparkles className="h-4 w-4 text-accent" />,
  good: <IconCheck className="h-4 w-4" />,
  warn: <IconAlert className="h-4 w-4" />,
  bad: <IconAlert className="h-4 w-4" />,
  info: <IconInfo className="h-4 w-4" />,
};

export function Callout({
  tone = 'neutral',
  title,
  children,
  action,
  icon,
  role,
  className,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  role?: 'status' | 'alert';
  className?: string;
}) {
  return (
    <div
      role={role}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm',
        TONE[tone],
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className="mt-0.5 shrink-0">{icon ?? DEFAULT_ICON[tone]}</span>
        <div className="min-w-0 flex-1">
          {title && <p className="font-semibold text-ink">{title}</p>}
          {children && <div className={cn('leading-relaxed', title ? 'mt-0.5 opacity-90' : '')}>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
