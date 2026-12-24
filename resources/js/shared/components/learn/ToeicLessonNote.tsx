import type { ReactNode } from 'react';
import type { MockItem, ToeicLesson } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { letterOf } from './MockQuestion';

/** Lời giải một câu TOEIC: dịch, cấu trúc, vì sao đúng, vì sao từng phương án kia sai, từ vựng. */
export function ToeicLessonNote({ lesson, item, picked }: { lesson: ToeicLesson; item: MockItem; picked: number | string | undefined }) {
  const wrong = Object.entries(lesson.wrong).map(([i, reason]) => ({ index: Number(i), reason }));
  return (
    <section aria-label={`Lời giải câu ${item.no}`} className="surface-2 border-line space-y-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed text-ink">
      <Badge tone="accent">{lesson.topic}</Badge>
      <Row label="Dịch nghĩa">{lesson.translation}</Row>
      {lesson.structure && <Row label="Cấu trúc">{lesson.structure}</Row>}
      <Row label="Vì sao đúng">{lesson.why}</Row>
      {(wrong.length > 0 || lesson.others) && (
        <Row label="Vì sao các đáp án kia sai">
          {lesson.others && <p>{lesson.others}</p>}
          {wrong.length > 0 && (
            <ul className="space-y-1">
              {wrong.map(({ index, reason }) => (
                <li key={index}>
                  <strong className="font-semibold">{optionLabel(item, index)}</strong>
                  {picked === index && <span className="text-[hsl(var(--bad))]"> (bạn chọn)</span>}: {reason}
                </li>
              ))}
            </ul>
          )}
        </Row>
      )}
      {lesson.vocab.length > 0 && (
        <Row label="Từ vựng">
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {lesson.vocab.map(({ word, meaning }) => (
              <li key={word}><strong className="font-semibold">{word}</strong>: {meaning}</li>
            ))}
          </ul>
        </Row>
      )}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-soft">{label}</p>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

/** "B. after", hoặc chỉ "B" khi đề không in phương án. */
export function optionLabel(item: MockItem, index: number): string {
  const letter = letterOf(index);
  const text = item.options?.[index]?.text;
  return text && text !== letter ? `${letter}. ${text}` : letter;
}
