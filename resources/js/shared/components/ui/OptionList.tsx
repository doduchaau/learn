import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { IconCheck, IconX } from './Icons';

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

export function OptionButton({
  children,
  letter,
  state = 'idle',
  centered = false,
  disabled,
  onClick,
  className,
}: {
  children: ReactNode;
  letter?: string;
  state?: OptionState;
  centered?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'focus-ring flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition',
        centered ? 'justify-center text-center' : 'text-left',
        state === 'idle' && 'surface border-line text-ink hover:border-accent/70 hover:bg-accent-soft/60',
        state === 'selected' && 'border-accent bg-accent-soft text-accent',
        state === 'correct' && 'tone-good',
        state === 'wrong' && 'tone-bad',
        'disabled:cursor-default',
        className,
      )}
    >
      {letter && (
        <span
          className={cn(
            'grid h-6 w-6 shrink-0 place-items-center rounded-md border text-xs font-semibold',
            state === 'selected'
              ? 'border-accent/40 bg-accent text-white'
              : state === 'correct'
                ? 'border-[hsl(var(--good-border))] bg-[hsl(var(--good))] text-white'
                : state === 'wrong'
                  ? 'border-[hsl(var(--bad-border))] bg-[hsl(var(--bad))] text-white'
                  : 'surface-2 border-line text-soft',
          )}
        >
          {letter}
        </span>
      )}
      <span className={cn('min-w-0', !centered && 'flex-1')}>{children}</span>
      {state === 'correct' && <IconCheck className="h-4 w-4 shrink-0" />}
      {state === 'wrong' && <IconX className="h-4 w-4 shrink-0" />}
    </button>
  );
}
