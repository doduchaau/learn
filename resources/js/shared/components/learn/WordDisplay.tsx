import type { Word } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/Badge';
import { SpeakButton } from './SpeakButton';

export function ReadingLine({ reading }: { reading: string }) {
  const { readingLabel } = useLanguage();
  return (
    <p className="surface-2 border-line inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-sm text-soft">
      <span className="text-[10px] font-semibold tracking-wider text-accent uppercase">{readingLabel}</span>
      <span className="font-medium text-ink">{reading}</span>
    </p>
  );
}

export function WordMetaBadges({ word }: { word: Word }) {
  const items: { label: string; value: string }[] = [];
  if (word.extra?.pos) items.push({ label: 'Loại', value: word.extra.pos });
  if (word.extra?.traditional && word.extra.traditional !== word.term) {
    items.push({ label: 'Phồn thể', value: word.extra.traditional });
  }
  if (word.extra?.radical) items.push({ label: 'Bộ', value: word.extra.radical });
  if (word.extra?.strokes) items.push({ label: 'Nét', value: String(word.extra.strokes) });

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {items.map((item) => (
        <Badge key={`${item.label}-${item.value}`} tone="neutral">
          <span className="opacity-70">{item.label}:</span>
          <span className="font-semibold text-ink">{item.value}</span>
        </Badge>
      ))}
    </div>
  );
}

export function ExampleBlock({
  text,
  reading,
  translationVi,
  withAudio = true,
  className,
}: {
  text: string;
  reading?: string;
  translationVi: string;
  withAudio?: boolean;
  className?: string;
}) {
  const { termFontClass } = useLanguage();

  return (
    <div className={cn('surface-2 border-line rounded-xl border px-4 py-3.5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={cn('text-base leading-relaxed font-medium text-ink', termFontClass)}>{text}</p>
          {reading && <p className="mt-1 text-xs text-soft">{reading}</p>}
          <p className="mt-1 text-sm text-soft italic">{translationVi}</p>
        </div>
        {withAudio && <SpeakButton text={text} variant="icon" ariaLabel="Nghe câu ví dụ" />}
      </div>
    </div>
  );
}
