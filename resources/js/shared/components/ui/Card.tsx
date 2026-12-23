import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type PanelVariant = 'default' | 'subtle' | 'accent' | 'hero';

const PANEL_VARIANT: Record<PanelVariant, string> = {
  default: 'surface-card border border-line',
  subtle: 'surface-2 border border-line',
  accent: 'surface-card border border-accent/30 bg-gradient-to-br from-[hsl(var(--accent-soft)/0.55)] to-[hsl(var(--surface))]',
  hero: 'surface-hero border border-accent/35',
};

export function Panel({
  children,
  className,
  as: Tag = 'div',
  variant = 'default',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
  variant?: PanelVariant;
}) {
  return <Tag className={cn('rounded-2xl', PANEL_VARIANT[variant], className)}>{children}</Tag>;
}

export function PanelHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && (
          <span className="bg-accent-soft text-accent mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-soft">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
