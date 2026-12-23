import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white shadow-xs hover:brightness-105',
  secondary: 'surface border border-line text-ink shadow-xs hover:border-accent/60 hover:bg-accent-soft/60',
  ghost: 'text-soft hover:text-ink hover:bg-accent-soft/70',
  danger: 'bg-rose-600 text-white shadow-xs hover:bg-rose-700',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs sm:text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  block,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.99]',
    'focus-ring disabled:opacity-45 disabled:pointer-events-none cursor-pointer',
    VARIANT[variant],
    SIZE[size],
    block && 'w-full',
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  children?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', block, className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={buttonClasses({ variant, size, block, className })}
    />
  );
}
