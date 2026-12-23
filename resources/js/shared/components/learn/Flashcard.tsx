import { useEffect, useState } from 'react';
import type { Card, Rating, Word } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Kbd } from '@/components/ui/Kbd';
import { RatingBar } from './RatingBar';
import { SpeakButton } from './SpeakButton';
import { ReadingLine, WordMetaBadges } from './WordDisplay';

const DIRECTION_HINT = {
  recognize: 'Nhìn chữ → nhớ nghĩa',
  recall: 'Nhìn nghĩa → nhớ chữ',
  listen: 'Nghe → nhận ra từ',
} as const;

export function Flashcard({
  word,
  card,
  onRate,
  onReport,
}: {
  word: Word;
  card: Card;
  onRate: (rating: Rating) => void;
  onReport?: (word: Word) => void;
}) {
  const { lang, termFontClass } = useLanguage();
  const [revealed, setRevealed] = useState(false);
  const [reported, setReported] = useState(false);

  // Thẻ mới thì mặt trước phải úp lại.
  useEffect(() => { setRevealed(false); setReported(false); }, [card.id]);

  const askingForTerm = card.direction === 'recall';
  const front = askingForTerm ? word.meaningVi : word.term;
  const unreviewed = !word.reviewedAt;
  const isShortHanzi = lang === 'zh' && !askingForTerm && [...word.term].length <= 2;

  // Phím tắt: cách = lật thẻ, 1–4 = chấm điểm.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (!revealed) return;
      const map: Record<string, Rating> = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
      const rating = map[e.key];
      if (rating) onRate(rating);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, onRate]);

  return (
    <div className="relative pb-3">
      {/* Lớp thẻ xếp chồng phía dưới tạo cảm giác bộ thẻ vật lý */}
      <div aria-hidden="true" className="surface-2 border-line mx-6 h-3 rounded-b-2xl border-x border-b opacity-65" />
      <div aria-hidden="true" className="surface border-line mx-3 -mt-3 h-3 rounded-b-2xl border-x border-b opacity-85" />

      <Panel className="animate-card-enter relative -mt-3 overflow-hidden">
        <div className="surface-2 border-line flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
          <Badge tone="accent">{DIRECTION_HINT[card.direction]}</Badge>
          <div className="flex items-center gap-1.5">
            {unreviewed && <Badge tone="warn">{vi.common.unreviewed}</Badge>}
            {word.topic && <Badge>{word.topic}</Badge>}
          </div>
        </div>

        <div className="relative flex min-h-64 flex-col items-center justify-center gap-4 px-5 py-10 text-center sm:min-h-72">
          {card.direction === 'listen' && !revealed ? (
            <div className="flex flex-col items-center gap-3">
              <div className="bg-accent-soft border-accent/30 grid h-20 w-20 place-items-center rounded-full border">
                <SpeakButton text={word.term} variant="button" buttonVariant="primary" size="md" />
              </div>
              <p className="text-xs text-soft">Nghe âm thanh rồi tự nhớ lại từ</p>
            </div>
          ) : (
            <div className="relative flex items-center justify-center">
              {isShortHanzi && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute h-32 w-32 text-[hsl(var(--line))] opacity-45"
                >
                  <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="1" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeDasharray="3 3" strokeWidth="1" />
                </svg>
              )}
              <p
                className={cn(
                  'relative z-10',
                  askingForTerm
                    ? 'text-2xl font-semibold text-ink sm:text-3xl'
                    : 'text-5xl font-semibold tracking-tight text-ink sm:text-6xl',
                  !askingForTerm && termFontClass,
                )}
              >
                {front}
              </p>
            </div>
          )}

          {revealed && (
            <div className="animate-card-enter border-line mt-2 flex w-full max-w-md flex-col items-center gap-3 border-t border-dashed pt-5">
              {askingForTerm ? (
                <p className={cn('text-4xl font-semibold text-ink sm:text-5xl', termFontClass)}>{word.term}</p>
              ) : (
                <p className="text-2xl font-semibold text-ink">{word.meaningVi}</p>
              )}
              <ReadingLine reading={word.reading} />
              {word.meaningEn && <p className="text-xs text-soft italic">{word.meaningEn}</p>}
              <WordMetaBadges word={word} />
            </div>
          )}
        </div>

        <div className="surface-2 border-line border-t px-5 py-4">
          {revealed ? (
            <>
              <RatingBar card={card} onRate={onRate} />
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                <SpeakButton text={word.term} variant="pill" />
                {onReport && (
                  <button
                    type="button"
                    disabled={reported}
                    onClick={() => { setReported(true); onReport(word); }}
                    className="focus-ring cursor-pointer rounded-md px-2 py-1 text-xs text-soft transition hover:text-ink disabled:cursor-default disabled:opacity-60"
                  >
                    {reported ? 'Đã báo, từ này chờ duyệt lại' : vi.common.reportIssue}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              <Button block size="lg" onClick={() => setRevealed(true)}>
                {vi.common.showAnswer}
              </Button>
              <p className="hidden items-center justify-center gap-1.5 text-[11px] text-soft sm:flex">
                <Kbd>Space</Kbd> <span>để lật thẻ</span>
                <span aria-hidden="true">·</span>
                <Kbd>1</Kbd>–<Kbd>4</Kbd> <span>để chấm</span>
              </p>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
