import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'surface-2 border-line inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink shadow-[0_1px_0_hsl(var(--line))]',
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function ShortcutBar({ items, className }: { items: readonly (readonly [string, string])[]; className?: string }) {
  return (
    <dl className={cn('flex flex-wrap gap-x-5 gap-y-2 text-xs text-soft', className)}>
      {items.map(([key, what]) => (
        <div key={key} className="flex items-center gap-1.5">
          <dt><Kbd>{key}</Kbd></dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
}
