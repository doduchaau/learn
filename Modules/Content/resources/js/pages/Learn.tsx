import { useMemo, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { levelLabeller } from '@/lib/levels';
import type { Level, Sentence, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { IconBrush } from '@/components/ui/Icons';
import { SpeakButton } from '@/components/learn/SpeakButton';
import { StrokeOrder } from '@/components/learn/StrokeOrder';
import { ExampleBlock, ReadingLine, WordMetaBadges } from '@/components/learn/WordDisplay';
import { SessionFrame } from '@/components/learn/SessionShell';

/** Học từ mới: xem mặt chữ, phiên âm, nghĩa tiếng Việt, nét chữ và câu ví dụ. */
export default function Learn({
  words,
  sentences,
  levels,
  newPerDay,
}: {
  words: Word[];
  sentences: Sentence[];
  levels: Level[];
  newPerDay: number;
}) {
  const { lang, href, termFontClass } = useLanguage();
  const limit = newPerDay;
  const batch = words;
  const levelLabel = useMemo(() => levelLabeller(levels), [levels]);

  const [index, setIndex] = useState(0);
  const [showStrokes, setShowStrokes] = useState(false);

  const word = batch[index];
  const example = sentences.find((s) => s.wordId === word?.id);
  const finished = index >= batch.length;

  function go(nextIndex: number) {
    setIndex(nextIndex);
    setShowStrokes(false);
  }

  if (finished || !word) {
    return (
      <SessionFrame>
        <PageHeader title={vi.nav.learn} description={`Đã xem hết ${batch.length} từ mới hôm nay.`} />
        <Panel variant="hero" className="p-6 sm:p-8">
          <p className="text-base font-medium text-ink">Hoàn thành lượt từ mới hôm nay.</p>
          <p className="mt-1 text-sm text-soft">Các từ này đã vào lịch ôn. Làm bài tập để nhớ chắc hơn.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <LinkButton to={href('practice')}>{vi.nav.practice}</LinkButton>
            <LinkButton to={href('today')} variant="secondary">{vi.nav.today}</LinkButton>
          </div>
        </Panel>
      </SessionFrame>
    );
  }

  return (
    <SessionFrame>
      <PageHeader
        title={vi.nav.learn}
        description={`Giới hạn ${limit} từ mỗi ngày để thẻ ôn không dồn về sau.`}
        action={<Badge tone="accent" className="tabular-nums">{index + 1}/{batch.length}</Badge>}
      />
      <ProgressBar value={index} max={batch.length} label="Tiến độ từ mới" className="mb-5" />

      <Panel key={word.id} className="animate-card-enter overflow-hidden">
        <div className="surface-2 border-line flex items-center justify-between gap-2 border-b px-5 py-3">
          <Badge>{levelLabel(word.levelId)}</Badge>
          <div className="flex items-center gap-1.5">
            {word.topic && <Badge>{word.topic}</Badge>}
            {!word.reviewedAt && <Badge tone="warn">{vi.common.unreviewed}</Badge>}
          </div>
        </div>

        <div className="flex flex-col items-center px-5 py-9 text-center sm:py-10">
          <p className={cn('text-5xl font-semibold tracking-tight text-ink sm:text-6xl', termFontClass)}>
            {word.term}
          </p>
          <div className="mt-4">
            <ReadingLine reading={word.reading} />
          </div>
          <p className="mt-5 text-2xl font-semibold text-ink">{word.meaningVi}</p>
          {word.meaningEn && <p className="mt-1 text-sm text-soft italic">{word.meaningEn}</p>}

          <div className="mt-3">
            <WordMetaBadges word={word} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <SpeakButton text={word.term} variant="pill" />
            {lang === 'zh' && (
              <Button
                size="sm"
                variant={showStrokes ? 'primary' : 'secondary'}
                aria-expanded={showStrokes}
                onClick={() => setShowStrokes((v) => !v)}
              >
                <IconBrush className="h-3.5 w-3.5" />
                <span>{showStrokes ? 'Ẩn nét chữ' : 'Xem nét chữ'}</span>
              </Button>
            )}
          </div>

          {lang === 'zh' && showStrokes && (
            <div className="animate-card-enter surface-2 border-line mt-5 flex w-full flex-wrap justify-center gap-4 rounded-2xl border p-4">
              {[...word.term].map((char, i) => (
                <StrokeOrder key={`${word.id}-${char}-${i}`} char={char} size={150} />
              ))}
            </div>
          )}
        </div>

        {example && (
          <div className="border-line border-t px-5 py-4">
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-soft uppercase">Câu ví dụ</p>
            <ExampleBlock
              text={example.text}
              reading={example.reading}
              translationVi={example.translationVi}
            />
          </div>
        )}

        <div className="surface-2 border-line flex items-center gap-2 border-t px-5 py-4">
          <Button variant="ghost" disabled={index === 0} onClick={() => go(index - 1)}>
            {vi.common.back}
          </Button>
          <Button block size="lg" onClick={() => go(index + 1)}>
            {index === batch.length - 1 ? vi.common.finish : vi.common.continue}
          </Button>
        </div>
      </Panel>

      <p className="mt-3 text-center text-xs text-soft">
        Nguồn: {word.source ?? '—'} · nghĩa tiếng Việt {word.reviewedAt ? 'đã duyệt' : 'dịch nháp, chưa duyệt'}
      </p>
    </SessionFrame>
  );
}
