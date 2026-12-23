import { useState } from 'react';
import type { MultipleChoicePayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OptionButton } from '@/components/ui/OptionList';
import { Feedback } from './Feedback';
import { ListenPrompt } from './ListenPrompt';
import { SpeakButton } from './SpeakButton';

const TITLES = {
  meaning: 'Chọn nghĩa đúng',
  term: 'Chọn từ có nghĩa này',
  reading: 'Chọn cách đọc đúng',
  listen: 'Nghe rồi chọn nghĩa đúng',
  blank: 'Chọn từ cho chỗ trống',
};

export function MultipleChoice({ payload, onDone }: { payload: MultipleChoicePayload; onDone: (correct: boolean) => void }) {
  const { termFontClass } = useLanguage();
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === payload.answerIndex;

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">{TITLES[payload.ask ?? 'meaning']}</p>

      {payload.ask === 'listen' ? (
        <div className="mt-3 py-4">
          <ListenPrompt text={payload.prompt} reading={payload.promptReading} revealed={answered} />
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center justify-center gap-2 py-4 text-center">
          <div className="flex items-center justify-center gap-3">
            <p className={cn('font-semibold text-ink', payload.ask === 'term' ? 'text-xl sm:text-2xl' : cn('text-3xl sm:text-4xl', termFontClass))}>{payload.prompt}</p>
            {/* Hỏi cách đọc mà cho nghe trước là lộ đáp án; hỏi từ thì đề là tiếng Việt. */}
            {(!payload.ask || (payload.ask === 'reading' && answered)) && <SpeakButton text={payload.prompt} variant="icon" />}
          </div>
          {payload.promptReading && <p className="text-sm font-medium text-soft">{payload.promptReading}</p>}
        </div>
      )}

      <ul className="mt-4 space-y-2">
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
            <li key={option}>
              <OptionButton
                letter={String.fromCharCode(65 + i)}
                state={state}
                disabled={answered}
                onClick={() => setPicked(i)}
              >
                <span className={payload.ask === 'term' ? termFontClass : undefined}>{option}</span>
              </OptionButton>
            </li>
          );
        })}
      </ul>

      {answered && (
        <div className="mt-4 space-y-3">
          <Feedback correct={correct}>
            {!correct && <p>Đáp án: <strong>{payload.options[payload.answerIndex]}</strong></p>}
            {payload.hintVi && <p className="mt-1">{payload.hintVi}</p>}
          </Feedback>
          <Button block size="lg" onClick={() => onDone(correct)}>{vi.common.next}</Button>
        </div>
      )}
    </Panel>
  );
}
