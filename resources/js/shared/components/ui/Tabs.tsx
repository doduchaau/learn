import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TabOption<T extends string> {
  key: T;
  label: string;
  badge?: string;
}

export function TabPills<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0',
        className,
      )}
    >
      {items.map((item) => {
        const active = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              'focus-ring inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
              active
                ? 'border-accent bg-accent-soft text-accent shadow-xs'
                : 'surface border-line text-soft hover:border-accent/40 hover:text-ink',
            )}
          >
            <span>{item.label}</span>
            {item.badge && <span className="text-[10px] opacity-65">{item.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function FilterChip({
  pressed,
  onClick,
  children,
  className,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'focus-ring inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition',
        pressed
          ? 'border-accent bg-accent-soft text-accent'
          : 'surface border-line text-soft hover:border-accent/40 hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}
