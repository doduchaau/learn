import { useMemo, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import type { Exercise, ExerciseType, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TabPills, type TabOption } from '@/components/ui/Tabs';
import { ExerciseView } from '@/components/learn/ExerciseView';
import { SessionFrame, SessionSummary } from '@/components/learn/SessionShell';
import { reportWrong, reportWrongWord } from '@/lib/mistakes';
import { Handwriting } from '@/components/learn/Handwriting';
import { TypingAnswer } from '@/components/learn/TypingAnswer';

const FILTERS: TabOption<ExerciseType | 'all'>[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'multiple_choice', label: 'Trắc nghiệm' },
  { key: 'matching', label: 'Ghép cặp' },
  { key: 'fill_blank', label: 'Điền từ' },
  { key: 'sentence_order', label: 'Sắp xếp câu' },
  { key: 'typing', label: 'Gõ đáp án', badge: 'Đợt 2' },
  { key: 'writing', label: 'Viết chữ', badge: 'Đợt 4' },
  { key: 'listening', label: 'Nghe hiểu' },
  { key: 'grammar', label: 'Ngữ pháp' },
  { key: 'dictation', label: 'Nghe và chép', badge: 'Đợt 2' },
  { key: 'reading', label: 'Đọc hiểu', badge: 'Đợt 2' },
  { key: 'speaking', label: 'Luyện nói', badge: 'Đợt 4' },
];

export default function Practice({
  exercises,
  typingWords,
  initialFilter = 'all',
}: {
  exercises: Exercise[];
  /** Từ cho hai dạng dựng thẳng từ từ vựng: gõ đáp án và viết chữ. */
  typingWords: Word[];
  initialFilter?: ExerciseType | 'all';
}) {
  const { lang, href } = useLanguage();
  const [filter, setFilter] = useState<ExerciseType | 'all'>(initialFilter);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });

  const list = useMemo(
    () => exercises.filter((e) => filter === 'all' || e.payload.type === filter),
    [exercises, filter],
  );

  const wordMode = filter === 'typing' || filter === 'writing';
  const current = list[index];
  const word = typingWords[index];
  const activeTotal = wordMode ? typingWords.length : list.length;
  const finished = index >= activeTotal;
  const isReading = !wordMode && current?.payload.type === 'reading';

  function reset(next: ExerciseType | 'all') {
    setFilter(next);
    setIndex(0);
    setScore({ correct: 0, wrong: 0 });
  }

  /** Ghi điểm rồi sang câu tiếp; null là câu bỏ qua, không tính đúng hay sai. */
  function next(ok: boolean | null) {
    if (ok !== null) {
      setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
    }
    setIndex((i) => i + 1);
  }

  return (
    <>
      <PageHeader
        title={vi.nav.practice}
        description="Bài tập sinh từ chính những từ bạn đang học. Trả lời sai sẽ tự vào sổ lỗi sai."
        action={<Badge tone="accent" className="tabular-nums">Đúng {score.correct} · Sai {score.wrong}</Badge>}
      />

      <TabPills
        // Viết tay theo nét chỉ có ở tiếng Trung.
        items={lang === 'zh' ? FILTERS : FILTERS.filter((f) => f.key !== 'writing')}
        value={filter}
        onChange={reset}
        label="Lọc dạng bài tập"
        className="mb-5"
      />

      {finished || (!wordMode && !current) ? (
        score.correct + score.wrong > 0 ? (
          <SessionSummary
            title="Hoàn thành lượt bài tập"
            description="Hết bài trong bộ lọc này."
            total={score.correct + score.wrong}
            correct={score.correct}
            wrong={score.wrong}
            actions={
              <>
                <LinkButton to={href('mistakes')} variant="secondary">{vi.nav.mistakes}</LinkButton>
                <LinkButton to={href('today')}>{vi.nav.today}</LinkButton>
              </>
            }
          />
        ) : (
          <SessionFrame>
            <Panel className="p-6">
              <p className="text-sm text-soft">
                Hết bài trong bộ lọc này. Đúng <strong className="text-ink tabular-nums">{score.correct}</strong>, sai{' '}
                <strong className="text-ink tabular-nums">{score.wrong}</strong>.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <LinkButton to={href('mistakes')} variant="secondary">{vi.nav.mistakes}</LinkButton>
                <LinkButton to={href('today')} variant="secondary">{vi.nav.today}</LinkButton>
              </div>
            </Panel>
          </SessionFrame>
        )
      ) : (
        <SessionFrame wide={isReading}>
          {wordMode && word ? (
            <>
              <ProgressBar value={index} max={typingWords.length} label="Tiến độ bài tập" className="mb-4" />
              {filter === 'writing' ? (
                <Handwriting
                  key={word.id}
                  word={word}
                  onDone={(ok) => {
                    if (ok === false) reportWrongWord(lang, word.id, 'writing');
                    next(ok);
                  }}
                />
              ) : (
                <TypingAnswer
                  key={word.id}
                  // Tiếng Anh thì hỏi bằng nghĩa: hiện sẵn mặt chữ thì chỉ còn là chép lại.
                  prompt={lang === 'zh' ? word.term : word.meaningVi}
                  expected={lang === 'zh' ? word.reading : word.term}
                  hintVi={lang === 'zh' ? word.meaningVi : word.reading}
                  onDone={(ok, typed) => {
                    if (!ok) reportWrongWord(lang, word.id, 'typing', typed);
                    next(ok);
                  }}
                />
              )}
            </>
          ) : (
            <>
              <ProgressBar value={index} max={list.length} label="Tiến độ bài tập" className="mb-4" />
              <ExerciseView
                key={current.id}
                payload={current.payload}
                onDone={(ok: boolean) => {
                  // Sai thì câu này vào sổ lỗi sai, hôm khác chữa lại.
                  if (!ok) reportWrong(lang, current.id);
                  next(ok);
                }}
              />
            </>
          )}
        </SessionFrame>
      )}
    </>
  );
}
