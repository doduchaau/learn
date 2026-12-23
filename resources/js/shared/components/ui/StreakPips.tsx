import { cn } from '@/lib/cn';

export function StreakPips({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Đúng ${value} trên ${max} lần liên tiếp`}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-2 w-6 rounded-full transition-colors',
            i < value ? 'bg-accent' : 'surface-3 border-line border',
          )}
        />
      ))}
      <span className="ml-1 text-xs font-medium text-soft tabular-nums">
        {value}/{max}
      </span>
    </div>
  );
}
