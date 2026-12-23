import { useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { silentVisit } from '@/lib/silentVisit';
import { applyRating } from '@/lib/fsrs';
import type { Card as CardModel, Exercise, Mistake, Rating, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Flashcard } from '@/components/learn/Flashcard';
import { SessionProgress, type Stage } from '@/components/learn/SessionProgress';
import { ExerciseView } from '@/components/learn/ExerciseView';
import { SessionFrame, SessionSummary } from '@/components/learn/SessionShell';
import { StreakPips } from '@/components/ui/StreakPips';
import { reportWrong } from '@/lib/mistakes';

type StageKey = 'review' | 'new' | 'practice' | 'mistakes' | 'summary';

const STAGE_LABEL: Record<Exclude<StageKey, 'summary'>, string> = {
  review: vi.session.stageReview,
  new: vi.session.stageNew,
  practice: vi.session.stagePractice,
  mistakes: vi.session.stageMistakes,
};

/**
 * Phiên học một ngày, chạy đúng thứ tự trong kế hoạch:
 * ôn thẻ đến hạn → học từ mới → làm bài tập → chữa lỗi sai → tổng kết.
 */
export default function Review({
  dueCards,
  newCards,
  words,
  exercises,
  mistakes,
  focus = null,
}: {
  dueCards: CardModel[];
  newCards: CardModel[];
  words: Word[];
  exercises: Exercise[];
  mistakes: Mistake[];
  /** Tên mục đang ôn chọn lọc ("Từ khó", "Du lịch"); null là phiên học hằng ngày. */
  focus?: string | null;
}) {
  const { lang, href } = useLanguage();
  // Mốc thời gian để đo mỗi lần chấm mất bao lâu, gửi kèm vào lịch sử ôn.
  const shownAt = useRef(Date.now());

  const practice = exercises;
  const mistakeList = mistakes;
  // Thẻ chỉ mang wordId; Laravel gửi kèm danh sách từ nên tra tại chỗ.
  const wordById = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);

  const [stage, setStage] = useState<StageKey>(dueCards.length ? 'review' : newCards.length ? 'new' : 'practice');
  const [index, setIndex] = useState(0);
  const [doneCount, setDoneCount] = useState({ review: 0, new: 0, practice: 0, mistakes: 0 });
  const [log, setLog] = useState<{ correct: number; wrong: number; ratings: Rating[] }>({ correct: 0, wrong: 0, ratings: [] });

  const stages: Stage[] = [
    { key: 'review', label: STAGE_LABEL.review, total: dueCards.length, done: doneCount.review },
    { key: 'new', label: STAGE_LABEL.new, total: newCards.length, done: doneCount.new },
    { key: 'practice', label: STAGE_LABEL.practice, total: practice.length, done: doneCount.practice },
    { key: 'mistakes', label: STAGE_LABEL.mistakes, total: mistakeList.length, done: doneCount.mistakes },
  ];

  function advance(from: Exclude<StageKey, 'summary'>, total: number) {
    setDoneCount((d) => ({ ...d, [from]: d[from] + 1 }));
    const nextIndex = index + 1;
    if (nextIndex < total) {
      setIndex(nextIndex);
      return;
    }
    setIndex(0);
    const order: StageKey[] = ['review', 'new', 'practice', 'mistakes', 'summary'];
    const totals: Record<string, number> = {
      review: dueCards.length, new: newCards.length, practice: practice.length, mistakes: mistakeList.length,
    };
    let next = order[order.indexOf(from) + 1];
    while (next !== 'summary' && totals[next] === 0) next = order[order.indexOf(next) + 1];
    setStage(next);
  }

  /**
   * Chấm một thẻ: ts-fsrs tính lịch kế tiếp ngay tại máy, rồi gửi trạng thái mới
   * lên Laravel lưu. `preserveState` để phiên học không bị dựng lại giữa chừng.
   */
  function rateCard(card: CardModel, rating: Rating, from: 'review' | 'new', total: number) {
    const next = applyRating(card, rating);

    router.post(
      `/${lang}/review/${card.id}`,
      {
        rating,
        state: next.state,
        stability: next.stability,
        difficulty: next.difficulty,
        reps: next.reps,
        lapses: next.lapses,
        dueAt: next.dueAt,
        durationMs: Math.min(600000, Date.now() - shownAt.current),
      },
      silentVisit,
    );
    shownAt.current = Date.now();

    setLog((l) => ({
      correct: l.correct + (rating === 'again' ? 0 : 1),
      wrong: l.wrong + (rating === 'again' ? 1 : 0),
      ratings: [...l.ratings, rating],
    }));
    advance(from, total);
  }

  /** Chữa lại một câu trong sổ lỗi sai: gửi kết quả lên server rồi sang câu tiếp. */
  function recheckMistake(correct: boolean) {
    const mistake = mistakeList[index];
    if (mistake) {
      router.patch(
        `/${lang}/mistakes/${mistake.id}`,
        { correct },
        silentVisit,
      );
    }
    recordExercise(correct, 'mistakes', mistakeList.length);
  }

  function recordExercise(correct: boolean, from: 'practice' | 'mistakes', total: number) {
    setLog((l) => ({ ...l, correct: l.correct + (correct ? 1 : 0), wrong: l.wrong + (correct ? 0 : 1) }));
    advance(from, total);
  }

  if (dueCards.length + newCards.length + practice.length === 0) {
    return (
      <SessionFrame>
        <Panel>
          <EmptyState
            title={focus ? `Chưa có gì để ôn ở mục ${focus}` : vi.today.allDone}
            description={focus ? 'Học thêm vài phiên rồi quay lại: mục này lấy từ những từ bạn đã học.' : 'Không còn thẻ đến hạn cho ngôn ngữ này.'}
            action={<LinkButton to={href('today')} variant="secondary">{vi.nav.today}</LinkButton>}
          />
        </Panel>
      </SessionFrame>
    );
  }

  if (stage === 'summary') {
    const total = log.correct + log.wrong;
    return (
      <SessionSummary
        title={vi.session.summary}
        description={focus ? `Xong lượt ôn: ${focus}.` : 'Xong phiên hôm nay.'}
        total={total}
        correct={log.correct}
        wrong={log.wrong}
        actions={
          <>
            <LinkButton to={href('today')}>{vi.nav.today}</LinkButton>
            <LinkButton to={href('mistakes')} variant="secondary">{vi.nav.mistakes}</LinkButton>
            <LinkButton to={href('stats')} variant="secondary">{vi.nav.stats}</LinkButton>
          </>
        }
      />
    );
  }

  const activeLabel = STAGE_LABEL[stage];
  // Ôn chọn lọc chỉ có một hai chặng, đừng bày cả những chặng trống của phiên hằng ngày.
  const shownStages = focus ? stages.filter((s) => s.total > 0) : stages;
  const isReadingExercise = stage === 'practice' && practice[index]?.payload.type === 'reading';

  return (
    <SessionFrame wide={isReadingExercise}>
      <PageHeader
        title={focus ? `${focus} · ${stage === 'review' ? 'Ôn thẻ' : activeLabel}` : activeLabel}
        action={<Badge tone="accent" className="tabular-nums">{vi.session.progress(doneCount[stage] + 1, stages.find((s) => s.key === stage)?.total ?? 0)}</Badge>}
      />
      <SessionProgress stages={shownStages} activeKey={stage} />

      {stage === 'review' && renderCard(dueCards[index], 'review', dueCards.length)}
      {stage === 'new' && renderCard(newCards[index], 'new', newCards.length)}

      {stage === 'practice' && practice[index] && (
        <ExerciseView
          key={practice[index].id}
          payload={practice[index].payload}
          onDone={(ok) => {
            if (!ok) reportWrong(lang, practice[index].id);
            recordExercise(ok, 'practice', practice.length);
          }}
        />
      )}

      {stage === 'mistakes' && mistakeList[index] && (
        <Panel className="animate-card-enter p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Chữa lại câu đã sai</p>
            <StreakPips value={mistakeList[index].correctStreak} />
          </div>
          <p className="mt-4 text-lg font-semibold text-ink">{mistakeList[index].prompt}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="tone-bad rounded-xl border px-3.5 py-2.5 text-sm">
              <span className="block text-[11px] font-semibold uppercase opacity-80">Bạn đã trả lời</span>
              <span className="mt-0.5 block font-medium">{mistakeList[index].yourAnswer}</span>
            </div>
            <div className="tone-good rounded-xl border px-3.5 py-2.5 text-sm">
              <span className="block text-[11px] font-semibold uppercase opacity-80">Đáp án</span>
              <span className="mt-0.5 block font-medium">{mistakeList[index].correctAnswer}</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-soft">Đúng {mistakeList[index].correctStreak}/3 lần liên tiếp — đủ 3 thì ra khỏi sổ.</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button size="lg" variant="secondary" onClick={() => recheckMistake(false)}>
              Vẫn chưa nhớ
            </Button>
            <Button size="lg" onClick={() => recheckMistake(true)}>Đã nhớ</Button>
          </div>
        </Panel>
      )}
    </SessionFrame>
  );

  function renderCard(card: CardModel | undefined, from: 'review' | 'new', total: number) {
    if (!card) return null;
    const word: Word | undefined = wordById.get(card.wordId);
    if (!word) return null;
    return (
      <Flashcard
        key={card.id}
        card={card}
        word={word}
        onRate={(rating) => rateCard(card, rating, from, total)}
        onReport={() => router.post(`/${lang}/words/${word.id}/report`, {}, silentVisit)}
      />
    );
  }
}
