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
import { reportWrong } from '@/lib/mistakes';
import { TypingAnswer } from '@/components/learn/TypingAnswer';

const FILTERS: TabOption<ExerciseType | 'all'>[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'multiple_choice', label: 'Trắc nghiệm' },
  { key: 'matching', label: 'Ghép cặp' },
  { key: 'fill_blank', label: 'Điền từ' },
  { key: 'sentence_order', label: 'Sắp xếp câu' },
  { key: 'typing', label: 'Gõ đáp án', badge: 'Đợt 2' },
  { key: 'dictation', label: 'Nghe và chép', badge: 'Đợt 2' },
  { key: 'reading', label: 'Đọc hiểu', badge: 'Đợt 2' },
  { key: 'speaking', label: 'Luyện nói', badge: 'Đợt 4' },
];

export default function Practice({ exercises, typingWords }: { exercises: Exercise[]; typingWords: Word[] }) {
  const { lang, href } = useLanguage();
  const [filter, setFilter] = useState<ExerciseType | 'all'>('all');
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });

  const list = useMemo(
    () => exercises.filter((e) => filter === 'all' || e.payload.type === filter),
    [exercises, filter],
  );

  const typingMode = filter === 'typing';
  const current = list[index];
  const typingWord = typingWords[index];
  const activeTotal = typingMode ? typingWords.length : list.length;
  const finished = index >= activeTotal;
  const isReading = !typingMode && current?.payload.type === 'reading';

  function reset(next: ExerciseType | 'all') {
    setFilter(next);
    setIndex(0);
    setScore({ correct: 0, wrong: 0 });
  }

  return (
    <>
      <PageHeader
        title={vi.nav.practice}
        description="Bài tập sinh từ chính những từ bạn đang học. Trả lời sai sẽ tự vào sổ lỗi sai."
        action={<Badge tone="accent" className="tabular-nums">Đúng {score.correct} · Sai {score.wrong}</Badge>}
      />

      <TabPills
        items={FILTERS}
        value={filter}
        onChange={reset}
        label="Lọc dạng bài tập"
        className="mb-5"
      />

      {finished || (!typingMode && !current) ? (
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
          {typingMode && typingWord ? (
            <>
              <ProgressBar value={index} max={typingWords.length} label="Tiến độ bài tập" className="mb-4" />
              <TypingAnswer
                key={typingWord.id}
                // Tiếng Anh thì hỏi bằng nghĩa: hiện sẵn mặt chữ thì chỉ còn là chép lại.
                prompt={lang === 'zh' ? typingWord.term : typingWord.meaningVi}
                expected={lang === 'zh' ? typingWord.reading : typingWord.term}
                hintVi={lang === 'zh' ? typingWord.meaningVi : typingWord.reading}
                onDone={(ok) => {
                  setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
                  setIndex((i) => i + 1);
                }}
              />
            </>
          ) : (
            <>
              <ProgressBar value={index} max={list.length} label="Tiến độ bài tập" className="mb-4" />
              <ExerciseView
                key={current.id}
                payload={current.payload}
                onDone={(ok: boolean) => {
                  setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
                  // Sai thì câu này vào sổ lỗi sai, hôm khác chữa lại.
                  if (!ok) reportWrong(lang, current.id);
                  setIndex((i) => i + 1);
                }}
              />
            </>
          )}
        </SessionFrame>
      )}
    </>
  );
}
