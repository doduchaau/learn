import type { MultipleChoicePayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { cn } from '@/lib/cn';
import { OptionButton } from '@/components/ui/OptionList';
import { ListenPrompt } from './ListenPrompt';

/**
 * Một câu trong bài kiểm tra: từ vựng, nghe, đọc hoặc ngữ pháp.
 * Khác MultipleChoice ở chỗ không chấm và không lộ đáp án.
 */
export function TestQuestion({
  payload,
  picked,
  disabled,
  onPick,
}: {
  payload: MultipleChoicePayload;
  picked?: number;
  disabled?: boolean;
  onPick: (choice: number) => void;
}) {
  const { termFontClass } = useLanguage();
  const longPrompt = payload.passage !== undefined || payload.ask === 'blank';

  return (
    <>
      {payload.passage && (
        <p className={cn('surface-2 border-line mt-4 rounded-xl border px-4 py-3 text-base leading-relaxed whitespace-pre-line text-ink', termFontClass)}>
          {payload.passage}
        </p>
      )}
      <div className="mt-4 py-3 text-center">
        {payload.ask === 'listen' ? (
          <ListenPrompt text={payload.prompt} />
        ) : (
          <p className={cn('font-semibold text-ink', longPrompt ? 'text-xl' : 'text-3xl sm:text-4xl', !payload.passage && termFontClass)}>
            {payload.prompt}
          </p>
        )}
        {payload.ask === 'blank' && payload.hintVi && <p className="mt-2 text-sm text-soft italic">{payload.hintVi}</p>}
      </div>
      <ul className="mt-4 space-y-2">
        {payload.options.map((option, i) => (
          <li key={option}>
            <OptionButton
              letter={String.fromCharCode(65 + i)}
              state={picked === i ? 'selected' : 'idle'}
              disabled={disabled}
              onClick={() => onPick(i)}
            >
              <span className={payload.ask === 'blank' ? termFontClass : undefined}>{option}</span>
            </OptionButton>
          </li>
        ))}
      </ul>
    </>
  );
}
