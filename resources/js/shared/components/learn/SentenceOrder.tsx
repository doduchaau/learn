import { useMemo, useState } from 'react';
import type { SentenceOrderPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Feedback } from './Feedback';

/** Sắp xếp câu: bấm từ ở kho để đưa lên dòng, bấm lại để trả về. */
export function SentenceOrder({ payload, onDone }: { payload: SentenceOrderPayload; onDone: (correct: boolean) => void }) {
  const { termFontClass } = useLanguage();
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const pool = useMemo(() => payload.tokens.map((text, index) => ({ text, index })), [payload.tokens]);
  const remaining = pool.filter((t) => !chosen.includes(t.index));
  const answerText = chosen.map((i) => payload.tokens[i]).join(' ');
  const correct = answerText.trim() === payload.answer.join(' ').trim();

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Sắp xếp thành câu đúng</p>
      <p className="mt-1.5 text-sm text-soft italic">{payload.translationVi}</p>

      <div
        aria-label="Câu đang xếp"
        className={cn(
          'surface-2 border-line mt-4 flex min-h-18 flex-wrap items-center gap-2 rounded-xl border border-dashed p-3.5 transition-colors',
          checked && (correct ? 'border-[hsl(var(--good-border))]' : 'border-[hsl(var(--bad-border))]'),
        )}
      >
        {chosen.length === 0 && <span className="text-sm text-soft">Bấm vào từ bên dưới để xếp câu</span>}
        {chosen.map((tokenIndex, position) => (
          <button
            key={`${tokenIndex}-${position}`}
            type="button"
            disabled={checked}
            onClick={() => setChosen((prev) => prev.filter((_, p) => p !== position))}
            className={cn(
              'bg-accent-soft text-accent border-accent/30 focus-ring cursor-pointer rounded-xl border px-3 py-1.5 text-sm font-semibold shadow-xs transition',
              'disabled:cursor-default',
              termFontClass,
            )}
          >
            {payload.tokens[tokenIndex]}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {remaining.map((token) => (
          <button
            key={token.index}
            type="button"
            disabled={checked}
            onClick={() => setChosen((prev) => [...prev, token.index])}
            className={cn(
              'surface border-line focus-ring cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-medium text-ink shadow-xs transition',
              'hover:border-accent hover:bg-accent-soft/60 disabled:cursor-default',
              termFontClass,
            )}
          >
            {token.text}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {checked ? (
          <>
            <Feedback correct={correct}>
              {!correct && <p className={termFontClass}>Đáp án: <strong>{payload.answer.join(' ')}</strong></p>}
            </Feedback>
            <Button block size="lg" onClick={() => onDone(correct)}>{vi.common.next}</Button>
          </>
        ) : (
          <Button block size="lg" disabled={remaining.length > 0} onClick={() => setChecked(true)}>
            {vi.common.check}
          </Button>
        )}
      </div>
    </Panel>
  );
}
