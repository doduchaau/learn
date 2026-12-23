import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { Word } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Feedback } from './Feedback';
import { TianzigeGrid, loadCharData, strokePalette } from './StrokeOrder';

/** Một chữ sai quá ngần này nét thì coi như chưa viết được. */
const MAX_WRONG_STROKES = 2;

const SIZE = 260;

/** Ô viết một chữ: nhìn nghĩa mà viết, không hiện bóng chữ. Sai ba lần một nét thì gợi ý nét đó. */
function WritingBox({ char, onWritten, onMissing }: { char: string; onWritten: (wrongStrokes: number) => void; onMissing: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onWritten, onMissing });
  callbacks.current = { onWritten, onMissing };

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    let alive = true;
    const writer = HanziWriter.create(node, char, {
      width: SIZE,
      height: SIZE,
      padding: 12,
      showCharacter: false,
      showOutline: false,
      showHintAfterMisses: 3,
      ...strokePalette(),
      charDataLoader: (character, onComplete) => {
        loadCharData(character).then(onComplete).catch(() => { if (alive) callbacks.current.onMissing(); });
      },
    });
    void writer.quiz({ onComplete: ({ totalMistakes }) => { if (alive) callbacks.current.onWritten(totalMistakes); } });

    return () => {
      alive = false;
      writer.cancelQuiz();
      node.innerHTML = '';
    };
  }, [char]);

  return (
    <div className="surface border-line relative mx-auto touch-none overflow-hidden rounded-2xl border shadow-xs" style={{ width: SIZE, height: SIZE }}>
      <TianzigeGrid />
      <div ref={holder} aria-label="Ô viết chữ" className="relative z-10 h-full w-full" />
    </div>
  );
}

/**
 * Viết tay theo nét: cho nghĩa và pinyin, viết lần lượt từng chữ Hán của từ.
 * `onDone(null)` là bỏ qua vì chưa có dữ liệu nét, không tính đúng hay sai.
 */
export function Handwriting({ word, onDone }: { word: Word; onDone: (correct: boolean | null) => void }) {
  const { termFontClass } = useLanguage();
  const chars = [...word.term].filter((c) => /\p{Script=Han}/u.test(c));
  const [wrongStrokes, setWrongStrokes] = useState<number[]>([]);
  const [gaveUp, setGaveUp] = useState(false);
  const [missing, setMissing] = useState(false);

  const finished = gaveUp || wrongStrokes.length === chars.length;
  const correct = !gaveUp && wrongStrokes.every((n) => n <= MAX_WRONG_STROKES);
  const index = wrongStrokes.length;

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Viết chữ có nghĩa này</p>
      <p className="mt-4 text-center text-2xl font-semibold text-ink">{word.meaningVi}</p>
      <p className="mt-1 text-center text-sm text-soft">{word.reading}</p>

      {missing ? (
        <div className="mt-5 space-y-3 text-center">
          <p className="text-sm text-soft">Chưa có dữ liệu nét cho từ này.</p>
          <Button block size="lg" onClick={() => onDone(null)}>Bỏ qua</Button>
        </div>
      ) : finished ? (
        <div className="mt-5 space-y-3">
          <p className={cn('text-center text-5xl font-semibold text-ink', termFontClass)}>{word.term}</p>
          <Feedback correct={correct}>
            {gaveUp
              ? <p>Xem lại thứ tự nét ở trang Từ vựng rồi viết lại sau.</p>
              : <p>{chars.map((c, i) => `${c}: sai ${wrongStrokes[i]} nét`).join(' · ')}</p>}
          </Feedback>
          <Button block size="lg" onClick={() => onDone(correct)}>{vi.common.next}</Button>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <WritingBox
            key={index}
            char={chars[index]}
            onWritten={(n) => setWrongStrokes((all) => [...all, n])}
            onMissing={() => setMissing(true)}
          />
          <p className="text-center text-xs text-soft tabular-nums">
            Chữ {index + 1}/{chars.length}. Sai ba lần một nét thì nét đó được gợi ý.
          </p>
          <Button block variant="secondary" onClick={() => setGaveUp(true)}>Không nhớ, xem chữ</Button>
        </div>
      )}
    </Panel>
  );
}
