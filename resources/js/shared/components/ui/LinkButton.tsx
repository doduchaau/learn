import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { buttonClasses, type ButtonSize } from './Button';

type LinkVariant = 'primary' | 'secondary' | 'ghost';

/** Nút nhưng là link — dùng chung token giao diện với Button để đồng bộ hoàn toàn. */
export function LinkButton({
  to,
  children,
  variant = 'primary',
  size = 'md',
  block,
  className,
}: {
  to: string;
  children: ReactNode;
  variant?: LinkVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={to}
      className={buttonClasses({ variant, size, block, className })}
    >
      {children}
    </Link>
  );
}
