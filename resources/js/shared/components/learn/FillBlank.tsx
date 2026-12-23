import { useState } from 'react';
import type { FillBlankPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OptionButton } from '@/components/ui/OptionList';
import { Feedback } from './Feedback';

export function FillBlank({ payload, onDone }: { payload: FillBlankPayload; onDone: (correct: boolean) => void }) {
  const { termFontClass } = useLanguage();
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === payload.answerIndex;
  const filled = answered ? payload.sentence.replace('___', payload.options[picked]) : payload.sentence;

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">{payload.title ? 'Ngữ pháp' : 'Điền từ vào câu'}</p>

      <p className={cn('mt-5 text-center text-2xl leading-relaxed font-medium text-ink sm:text-[26px]', termFontClass)}>
        {filled.split('___').map((part, i, arr) => (
          <span key={i}>
            {part}
            {i < arr.length - 1 && (
              <span className="bg-accent-soft text-accent border-accent/40 mx-1 inline-block min-w-12 rounded-lg border border-dashed px-3 py-0.5 align-middle">
                &nbsp;
              </span>
            )}
          </span>
        ))}
      </p>
      {payload.reading && <p className="mt-2.5 text-center text-sm text-soft">{payload.reading}</p>}
      <p className="mt-1 text-center text-sm text-soft italic">{payload.translationVi}</p>

      <div className="mt-6 grid grid-cols-2 gap-2.5">
        {payload.options.map((option, i) => {
          const isAnswer = i === payload.answerIndex;
          const isPicked = i === picked;
          const state = answered
            ? isAnswer
              ? 'correct'
              : isPicked
                ? 'wrong'
                : 'idle'
            : 'idle';

          return (
            <OptionButton
              key={option}
              centered
              state={state}
              disabled={answered}
              onClick={() => setPicked(i)}
              className={termFontClass}
            >
              {option}
            </OptionButton>
          );
        })}
      </div>

      {answered && (
        <div className="mt-4 space-y-3">
          <Feedback correct={correct}>
            {!correct && <p>Đáp án: <strong>{payload.options[payload.answerIndex]}</strong></p>}
            {payload.title && <p className="mt-1">{payload.title}</p>}
          </Feedback>
          <Button block size="lg" onClick={() => onDone(correct)}>{vi.common.next}</Button>
        </div>
      )}
    </Panel>
  );
}
