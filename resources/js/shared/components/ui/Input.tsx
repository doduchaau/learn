import type { InputHTMLAttributes, Ref, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { IconSearch, IconX } from './Icons';

export function inputClassName(className?: string, state?: 'default' | 'good' | 'bad') {
  return cn(
    'surface border-line h-10 w-full rounded-xl border px-3 text-sm text-ink placeholder:text-soft/75 transition',
    'focus-ring disabled:opacity-50',
    state === 'good' && 'border-[hsl(var(--good))]',
    state === 'bad' && 'border-[hsl(var(--bad))]',
    className,
  );
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
  state?: 'default' | 'good' | 'bad';
}

export function TextInput({ className, state = 'default', ref, ...rest }: TextInputProps) {
  return <input ref={ref} {...rest} className={inputClassName(className, state)} />;
}

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  ref?: Ref<HTMLInputElement>;
  onClear?: () => void;
}

export function SearchInput({ value, onClear, className, ref, ...rest }: SearchInputProps) {
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);

  return (
    <div className={cn('relative flex-1 min-w-0', className)}>
      <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-soft" />
      <input
        ref={ref}
        type="search"
        value={value}
        {...rest}
        className={inputClassName('pl-9 pr-8')}
      />
      {hasValue && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Xoá từ khoá"
          className="focus-ring absolute top-1/2 right-2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-soft hover:text-ink"
        >
          <IconX className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function SelectInput({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...rest}
      className={cn(
        'surface border-line h-10 rounded-xl border px-3 text-sm text-ink transition focus-ring cursor-pointer',
        className,
      )}
    />
  );
}

export function Checkbox({
  label,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm text-soft hover:text-ink', className)}>
      <input
        type="checkbox"
        {...rest}
        className="h-4 w-4 rounded border-[hsl(var(--line))] accent-[hsl(var(--accent))]"
      />
      <span>{label}</span>
    </label>
  );
}
