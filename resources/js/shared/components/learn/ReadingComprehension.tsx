import { useState } from 'react';
import type { ReadingPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { speechAvailable } from '@/lib/speech';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { OptionButton } from '@/components/ui/OptionList';
import { Feedback } from './Feedback';
import { SpeakButton } from './SpeakButton';

/**
 * Đọc hiểu (đợt 2).
 * Trên desktop: bài đọc cố định bên trái, câu hỏi bên phải để tra chéo mượt mà.
 * Trên mobile: bài đọc nằm trên, câu hỏi lần lượt bên dưới.
 */
export function ReadingComprehension({ payload, onDone }: { payload: ReadingPayload; onDone: (correct: boolean) => void }) {
  const { termFontClass, readingLabel } = useLanguage();
  const [showTranslation, setShowTranslation] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);

  const total = payload.questions.length;
  const question = payload.questions[index];
  const answered = picked !== null;
  const correct = picked === question.answerIndex;
  const last = index === total - 1;

  function next() {
    if (!correct) setWrong((n) => n + 1);
    if (last) onDone(wrong === 0 && correct);
    else {
      setIndex((i) => i + 1);
      setPicked(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      <Panel className="p-5 sm:p-6 lg:sticky lg:top-21 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Bài đọc</p>
            <h2 className={cn('mt-1 text-lg font-semibold text-ink sm:text-xl', termFontClass)}>{payload.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {speechAvailable() && <SpeakButton text={payload.passage} variant="pill" />}
            <Badge tone="accent">{total} câu hỏi</Badge>
          </div>
        </div>

        <div className="surface-2 border-line mt-4 rounded-xl border p-4 sm:p-5">
          <p className={cn('text-base leading-loose whitespace-pre-line text-ink sm:text-[17px]', termFontClass)}>
            {payload.passage}
          </p>
        </div>

        {payload.reading && (
          <p className="mt-3 text-sm leading-relaxed text-soft">
            {readingLabel}: {payload.reading}
          </p>
        )}

        <div className="border-line mt-4 flex flex-wrap gap-2 border-t pt-4">
          <Button size="sm" variant="secondary" aria-expanded={showTranslation} onClick={() => setShowTranslation((v) => !v)}>
            {showTranslation ? 'Ẩn bản dịch' : 'Xem bản dịch tiếng Việt'}
          </Button>
          {payload.glossary && payload.glossary.length > 0 && (
            <Button size="sm" variant="ghost" aria-expanded={showGlossary} onClick={() => setShowGlossary((v) => !v)}>
              {showGlossary ? 'Ẩn từ khó' : `Từ khó (${payload.glossary.length})`}
            </Button>
          )}
        </div>

        {showTranslation && (
          <p className="animate-card-enter surface-2 border-line mt-3 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-ink">
            {payload.translationVi}
          </p>
        )}

        {showGlossary && payload.glossary && (
          <ul className="animate-card-enter surface-2 border-line divide-line mt-3 divide-y rounded-xl border px-4">
            {payload.glossary.map((g) => (
              <li key={g.term} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <span className={cn('font-semibold text-ink', termFontClass)}>{g.term}</span>
                <span className="text-right text-soft">{g.meaningVi}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-3 lg:col-span-5">
        <ProgressBar value={index} max={total} label="Tiến độ câu hỏi đọc hiểu" />

        <Panel className="p-5 sm:p-6">
          <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">
            Câu {index + 1}/{total}
          </p>
          <p className={cn('mt-2 text-base font-semibold text-ink', termFontClass)}>{question.prompt}</p>

          <div className="mt-4 space-y-2">
            {question.options.map((option, i) => {
              const isAnswer = i === question.answerIndex;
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
                  letter={String.fromCharCode(65 + i)}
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
            <div className="animate-card-enter mt-4 space-y-3">
              <Feedback correct={correct}>
                {!correct && (
                  <p>
                    Đáp án: <strong>{question.options[question.answerIndex]}</strong>. Đọc lại bài ở trên để thấy chỗ trả lời.
                  </p>
                )}
              </Feedback>
              <Button block size="lg" onClick={next}>
                {last ? vi.common.finish : vi.common.next}
              </Button>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
