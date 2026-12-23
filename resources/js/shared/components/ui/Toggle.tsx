import { cn } from '@/lib/cn';

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors',
        checked ? 'bg-accent border-accent' : 'surface-3 border-line',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-all',
          checked ? 'left-5.5' : 'left-0.5',
        )}
      />
    </button>
  );
}
