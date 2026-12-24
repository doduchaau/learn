import { useState } from 'react';
import { useLanguage } from '@/lib/language';
import { shortDate } from '@/lib/format';
import type { MockAnswers, MockContent, QuizAttempt, ToeicLesson } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { FilterChip } from '@/components/ui/Tabs';
import { SessionFrame } from '@/components/learn/SessionShell';
import { ToeicReview } from '@/components/learn/ToeicReview';

/** Kết quả bài TOEIC ngắn: điểm từng phần, điểm kiến thức hay sai, rồi lời giải từng câu. */
export default function QuizReport({
  attempt,
  content,
  answers,
  correct,
  lessons,
}: {
  attempt: QuizAttempt;
  content: MockContent;
  answers: MockAnswers;
  correct: Record<number, boolean>;
  lessons: Record<number, ToeicLesson>;
}) {
  const { href } = useLanguage();
  const wrongCount = attempt.total - (attempt.correct ?? 0);
  const [onlyWrong, setOnlyWrong] = useState(wrongCount > 0);

  return (
    <SessionFrame>
      <PageHeader
        title="Kết quả bài luyện TOEIC"
        description={shortDate(attempt.finishedAt!)}
        action={<LinkButton to={href('exam')} size="sm">Luyện bài khác</LinkButton>}
      />

      <Panel variant="hero" className="p-6">
        <p className="text-4xl font-semibold tracking-tight text-ink tabular-nums">
          {attempt.correct} <span className="text-lg font-normal text-soft">/ {attempt.total} câu đúng</span>
        </p>
        <ul className="mt-5 space-y-3">
          {content.parts.map((part) => {
            const numbers = part.groups.flatMap((group) => group.items.map((item) => item.no));
            const right = numbers.filter((no) => correct[no]).length;
            return (
              <li key={part.key} className="flex items-center gap-4">
                <span className="min-w-0 flex-1 text-sm text-ink">{part.label}</span>
                <div className="w-24 shrink-0 sm:w-40">
                  <ProgressBar value={right} max={numbers.length} label={part.label} />
                </div>
                <span className="w-10 shrink-0 text-right text-sm text-soft tabular-nums">{right}/{numbers.length}</span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <WeakTopics correct={correct} lessons={lessons} />

      <Panel className="mt-4">
        <PanelHeader
          title="Sửa bài"
          subtitle={wrongCount > 0 ? `${wrongCount} câu sai hoặc bỏ trống.` : 'Bạn làm đúng hết.'}
          action={wrongCount > 0 && <FilterChip pressed={onlyWrong} onClick={() => setOnlyWrong((v) => !v)}>Chỉ câu sai</FilterChip>}
        />
        <ToeicReview parts={content.parts} answers={answers} correct={correct} lessons={lessons} onlyWrong={onlyWrong} />
      </Panel>
    </SessionFrame>
  );
}

/** Gom câu sai theo điểm kiến thức. Phần sau dấu "·" là chi tiết của riêng từng câu nên không dùng để gom. */
function WeakTopics({ correct, lessons }: { correct: Record<number, boolean>; lessons: Record<number, ToeicLesson> }) {
  const counts = new Map<string, number[]>();
  for (const [no, lesson] of Object.entries(lessons)) {
    if (correct[Number(no)]) continue;
    const topic = lesson.topic.split(' · ')[0];
    counts.set(topic, [...(counts.get(topic) ?? []), Number(no)]);
  }
  if (counts.size === 0) return null;
  return (
    <Panel className="mt-4">
      <PanelHeader title="Kiến thức cần ôn" />
      <ul className="divide-line divide-y">
        {[...counts].sort(([, a], [, b]) => b.length - a.length).map(([topic, numbers]) => (
          <li key={topic} className="flex justify-between gap-4 px-5 py-2.5 text-sm">
            <span className="text-ink">{topic}</span>
            <span className="text-soft tabular-nums">câu {numbers.join(', ')}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
