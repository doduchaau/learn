import { useState } from 'react';
import { useLanguage } from '@/lib/language';
import { cn } from '@/lib/cn';
import { useMockAttempt } from '@/lib/useMockAttempt';
import type { MockAnswers, MockContent } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ListenButton } from '@/components/learn/MockQuestion';
import { SessionFrame } from '@/components/learn/SessionShell';
import { ToeicChoice, ToeicMaterial } from '@/components/learn/ToeicQuestion';

/** Làm bài TOEIC ngắn: mỗi trang một nhóm câu, không đồng hồ, nghe lại được, bài lưu dần. */
export default function QuizRunner({ attemptId, content, answers: saved }: { attemptId: number; content: MockContent; answers: MockAnswers }) {
  const { lang } = useLanguage();
  const { answers, answer, submit, sending, isDone } = useMockAttempt(`/${lang}/exam/quiz/${attemptId}`, saved);
  const pages = content.parts.flatMap((part) => part.groups.map((group) => ({ part, group })));
  const numbers = pages.flatMap(({ group }) => group.items.map((item) => item.no));
  // Mở lại bài dở thì tới ngay câu đầu tiên chưa làm.
  const [index, setIndex] = useState(() => Math.max(0, pages.findIndex(({ group }) => group.items.some((item) => !isDone(item.no)))));
  const [confirming, setConfirming] = useState(false);

  const { part, group } = pages[index];
  const mediaBase = group.origin?.mediaBase ?? '';
  const doneCount = numbers.filter(isDone).length;
  const isLast = index === pages.length - 1;
  const go = (next: number) => {
    setIndex(next);
    setConfirming(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <SessionFrame wide>
      <PageHeader title="Luyện câu TOEIC" description="Không giới hạn giờ. Nộp bài xong mới xem được đáp án và lời giải." />
      <ProgressBar value={doneCount} max={numbers.length} label="Số câu đã trả lời" className="mb-5" />

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          <p className="text-sm font-medium text-soft">{part.label}</p>
          <Panel key={index} className="animate-card-enter space-y-6 p-5 sm:p-6">
            <ToeicMaterial of={group} mediaBase={mediaBase} />
            <ListenButton source={group} mediaBase={mediaBase} />
            {group.items.map((item) => (
              <div key={item.no} className="space-y-3">
                {!group.audio && <ListenButton source={item} mediaBase={mediaBase} />}
                <ToeicChoice item={item} value={answers[item.no]} onAnswer={(value) => answer(item.no, value)} />
              </div>
            ))}
          </Panel>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)}>Trang trước</Button>
            <Button variant={isLast ? 'secondary' : 'primary'} disabled={isLast} onClick={() => go(index + 1)}>Trang sau</Button>
            <Button className="ml-auto" variant={isLast ? 'primary' : 'secondary'} disabled={sending} onClick={() => (doneCount === numbers.length ? submit() : setConfirming(true))}>
              Nộp bài
            </Button>
          </div>

          {confirming && (
            <Panel variant="hero" className="p-5">
              <p className="text-sm font-medium text-ink">Còn {numbers.length - doneCount} câu chưa trả lời. Vẫn nộp bài?</p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => setConfirming(false)}>Huỷ</Button>
                <Button disabled={sending} onClick={submit}>Nộp ngay</Button>
              </div>
            </Panel>
          )}
        </div>

        <Panel className="p-4 lg:sticky lg:top-21 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Phiếu trả lời</span>
            <span className="text-soft tabular-nums">{doneCount}/{numbers.length} đã làm</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pages.flatMap((page, i) => page.group.items.map(({ no }) => (
              <button
                key={no}
                type="button"
                aria-label={`Tới câu ${no}${isDone(no) ? ', đã trả lời' : ''}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={cn(
                  'focus-ring h-8 w-9 cursor-pointer rounded-lg border text-xs font-semibold tabular-nums transition',
                  isDone(no) ? 'border-accent/50 bg-accent-soft text-accent' : 'surface-2 border-line text-soft hover:text-ink',
                  i === index && 'ring-2 ring-[hsl(var(--accent))]',
                )}
              >
                {no}
              </button>
            )))}
          </div>
        </Panel>
      </div>
    </SessionFrame>
  );
}
