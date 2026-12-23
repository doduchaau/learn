import type { ReactNode } from 'react';
import { Panel } from './Card';
import { cn } from '@/lib/cn';

type StatTone = 'accent' | 'good' | 'warn' | 'neutral';

const ICON_TONE: Record<StatTone, string> = {
  accent: 'bg-accent-soft text-accent',
  good: 'tone-good border',
  warn: 'tone-warn border',
  neutral: 'surface-3 text-soft',
};

export function StatTile({
  label,
  value,
  unit,
  hint,
  icon,
  tone = 'accent',
  highlight,
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <Panel variant={highlight ? 'accent' : 'default'} className={cn('px-4 py-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">{label}</p>
        {icon && (
          <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-xl', ICON_TONE[tone])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-[28px]">{value}</span>
        {unit && <span className="text-xs font-medium text-soft sm:text-sm">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-soft">{hint}</p>}
    </Panel>
  );
}
