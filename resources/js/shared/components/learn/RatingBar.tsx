import type { Card, Rating } from '@/lib/types';
import { previewAll } from '@/lib/fsrs';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';

const TONE: Record<Rating, string> = {
  again: 'border-[hsl(var(--bad-border))] text-[hsl(var(--bad-ink))] hover:bg-[hsl(var(--bad-soft))]',
  hard: 'border-[hsl(var(--warn-border))] text-[hsl(var(--warn-ink))] hover:bg-[hsl(var(--warn-soft))]',
  good: 'border-[hsl(var(--good-border))] text-[hsl(var(--good-ink))] hover:bg-[hsl(var(--good-soft))]',
  easy: 'border-[hsl(var(--info-border))] text-[hsl(var(--info-ink))] hover:bg-[hsl(var(--info-soft))]',
};

/** Bốn nút chấm FSRS, kèm khoảng ôn kế tiếp để biết hậu quả trước khi bấm. */
export function RatingBar({
  card,
  onRate,
}: {
  card: Pick<Card, 'stability' | 'difficulty' | 'reps'>;
  onRate: (rating: Rating) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {previewAll(card).map(({ rating, label }, idx) => (
        <button
          key={rating}
          type="button"
          onClick={() => onRate(rating)}
          className={cn(
            'surface focus-ring relative flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-sm font-semibold transition active:scale-[0.98]',
            TONE[rating],
          )}
        >
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-2 hidden font-mono text-[10px] opacity-45 sm:inline"
          >
            {idx + 1}
          </span>
          <span>{vi.rating[rating]}</span>
          <span className="text-[11px] font-normal opacity-75 tabular-nums">{label}</span>
        </button>
      ))}
    </div>
  );
}
