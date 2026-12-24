import { cn } from '@/lib/cn';
import type { MockAnswers, MockPart, MockStimulus, ToeicLesson } from '@/lib/types';
import { ListenButton } from './MockQuestion';
import { ToeicLessonNote, optionLabel } from './ToeicLessonNote';
import { ToeicMaterial } from './ToeicQuestion';

/** Xem lại từng câu trắc nghiệm TOEIC sau khi nộp: băng, lời thoại, đáp án và lời giải nếu có. */
export function ToeicReview({
  parts,
  answers,
  correct,
  lessons,
  onlyWrong,
  mediaBase = '',
}: {
  parts: MockPart[];
  answers: MockAnswers;
  correct: Record<number, boolean>;
  lessons: Record<number, ToeicLesson>;
  onlyWrong: boolean;
  /** Dùng khi cả bài lấy từ một đề; bài bốc từ nhiều đề thì mỗi nhóm có đường dẫn riêng. */
  mediaBase?: string;
}) {
  return (
    <ul className="divide-line divide-y">
      {parts.flatMap((part) => part.groups.map((group) => {
        const items = group.items.filter((item) => !onlyWrong || !correct[item.no]);
        if (items.length === 0) return null;
        const base = group.origin?.mediaBase ?? mediaBase;
        const passage = group.items.map((item) => lessons[item.no]?.passage).find(Boolean);
        return (
          <li key={group.items[0].no} className="space-y-4 px-5 py-5">
            <p className="text-xs text-soft">
              {part.label}{group.origin && ` · ${group.origin.title}, câu ${originRange(group.items)}`}
            </p>
            <ToeicMaterial of={group} mediaBase={base} />
            <Heard source={group} mediaBase={base} />
            {passage && (
              <details className="text-sm">
                <summary className="focus-ring cursor-pointer rounded text-accent">Nội dung bài bằng tiếng Việt</summary>
                <p className="mt-2 leading-relaxed text-ink">{passage}</p>
              </details>
            )}
            {items.map((item) => (
              <div key={item.no} className="space-y-1.5">
                <p className="font-medium text-ink">
                  <span className="mr-2 text-accent tabular-nums">{item.no}.</span>{item.prompt}
                </p>
                {/* Part 1 và 2: lời đọc nằm ở từng câu. Part 3, 4 thì chỉ là câu hỏi đọc lại, khỏi in. */}
                {!group.script && !group.audio && <Heard source={item} mediaBase={base} />}
                <p className="text-sm text-soft">
                  Bạn chọn: <span className={cn('font-medium', correct[item.no] ? 'text-[hsl(var(--good))]' : 'text-[hsl(var(--bad))]')}>{chosen(item, answers[item.no])}</span>
                </p>
                {!correct[item.no] && (
                  <p className="text-sm text-soft">
                    Đáp án: <span className="font-medium text-[hsl(var(--good))]">{chosen(item, item.answer as number)}</span>
                  </p>
                )}
                {lessons[item.no] && <ToeicLessonNote lesson={lessons[item.no]} item={item} picked={answers[item.no]} />}
              </div>
            ))}
          </li>
        );
      }))}
    </ul>
  );
}

function chosen(item: Parameters<typeof optionLabel>[0], value: number | string | undefined): string {
  return typeof value === 'number' ? optionLabel(item, value) : 'bỏ trống';
}

function originRange(items: { originNo?: number }[]): string {
  const [first, last] = [items[0].originNo, items[items.length - 1].originNo];
  return first === last ? `${first}` : `${first}–${last}`;
}

function Heard({ source, mediaBase }: { source: MockStimulus; mediaBase: string }) {
  if (!source.script && !source.audio) return null;
  return (
    <div className="space-y-2">
      <ListenButton source={source} mediaBase={mediaBase} />
      <div className="text-sm leading-relaxed text-ink">
        {source.script?.filter((line) => line.who !== 'N').map((line, i) => (
          <p key={i}><span className="mr-1.5 text-soft">{line.who?.startsWith('W') ? 'Nữ' : 'Nam'}:</span>{line.text}</p>
        ))}
      </div>
    </div>
  );
}
