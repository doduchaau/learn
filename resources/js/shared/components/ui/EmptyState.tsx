import type { ReactNode } from 'react';
import { IconSparkles } from './Icons';

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-6 py-12 text-center">
      <div className="surface-3 border-line grid h-11 w-11 place-items-center rounded-2xl border text-soft">
        {icon ?? <IconSparkles className="h-5 w-5" />}
      </div>
      <p className="text-base font-semibold text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm leading-relaxed text-soft">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
