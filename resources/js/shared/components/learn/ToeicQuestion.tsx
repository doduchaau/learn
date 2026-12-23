import { cn } from '@/lib/cn';
import type { MockItem, MockStimulus } from '@/lib/types';
import { OptionButton } from '@/components/ui/OptionList';
import { letterOf } from './MockQuestion';

/** Tranh, bảng biểu, bài đọc của đề TOEIC. Bài đọc là ảnh chụp trang đề nên để rộng hết cỡ cho dễ đọc. */
export function ToeicMaterial({ of, mediaBase }: { of: MockStimulus; mediaBase: string }) {
  const images = [...(of.image ? [of.image] : []), ...(of.images ?? [])];
  return (
    <>
      {images.map((name, i) => (
        <img
          key={name}
          src={mediaBase + encodeURIComponent(name)}
          alt={of.images ? `Bài đọc ${i + 1}` : 'Hình của câu hỏi'}
          className={cn('border-line rounded-xl border bg-white object-contain', of.images ? 'w-full max-w-3xl' : 'max-h-96 max-w-full')}
        />
      ))}
      {of.passage && <p className="surface-2 border-line rounded-xl border px-4 py-3 text-base leading-relaxed whitespace-pre-line text-ink">{of.passage}</p>}
    </>
  );
}

/** Một câu trắc nghiệm. Part 1 và 2 không in phương án ra đề, chỉ nghe rồi chọn chữ cái. */
export function ToeicChoice({
  item,
  value,
  onAnswer,
}: {
  item: MockItem;
  value: number | string | undefined;
  onAnswer: (value: number) => void;
}) {
  const heardOnly = item.options?.every((option, i) => option.text === letterOf(i)) ?? false;
  return (
    <section aria-label={`Câu ${item.no}`} className="space-y-2.5">
      <p className="text-base font-medium text-ink">
        <span className="mr-2 font-semibold text-accent tabular-nums">{item.no}.</span>
        {item.prompt ?? (heardOnly ? 'Nghe rồi chọn đáp án' : 'Chọn đáp án cho chỗ trống')}
      </p>
      {heardOnly ? (
        <div className="flex flex-wrap gap-2">
          {item.options?.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Câu ${item.no}: ${letterOf(i)}`}
              aria-pressed={value === i}
              onClick={() => onAnswer(i)}
              className={cn(
                'focus-ring h-11 w-14 cursor-pointer rounded-xl border text-sm font-semibold transition',
                value === i ? 'border-accent bg-accent text-white' : 'surface border-line text-ink hover:border-accent/70',
              )}
            >
              {letterOf(i)}
            </button>
          ))}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {item.options?.map((option, i) => (
            <li key={i}>
              <OptionButton letter={letterOf(i)} state={value === i ? 'selected' : 'idle'} onClick={() => onAnswer(i)} className="py-2">
                {option.text}
              </OptionButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
