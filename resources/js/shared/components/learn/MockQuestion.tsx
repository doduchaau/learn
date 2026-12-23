import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { playScript } from '@/lib/examVoice';
import { lacksVoice, speakLines } from '@/lib/speech';
import { cn } from '@/lib/cn';
import type { MockGroup, MockOption, MockStimulus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { IconVolume } from '@/components/ui/Icons';

export const letterOf = (index: number) => String.fromCharCode(65 + index);

/** Dừng băng đang phát ở câu khác, để hai băng không chồng tiếng. */
let stopCurrent = () => {};

/** Nút nghe của một câu: phát file âm thanh nếu đề có, không thì máy đọc lời thoại. */
export function ListenButton({
  source,
  mediaBase,
  playsLeft,
  onPlay,
}: {
  source: MockStimulus;
  mediaBase: string;
  /** Bỏ trống thì nghe bao nhiêu lần cũng được, dùng ở trang xem lại. */
  playsLeft?: number;
  onPlay?: () => void;
}) {
  const { lang } = useLanguage();
  const [playing, setPlaying] = useState(false);
  const stop = useRef<() => void>(() => {});

  // Rời trang thì dừng băng của chính mình.
  useEffect(() => () => stop.current(), []);

  if (!source.audio && !source.script) return null;
  const noVoice = !source.audio && lacksVoice(lang);

  function play() {
    stopCurrent();
    const done = () => setPlaying(false);
    if (source.audio) {
      const audio = new Audio(mediaBase + encodeURIComponent(source.audio));
      audio.onended = audio.onerror = done;
      stop.current = () => audio.pause();
      void audio.play().catch(done);
    } else {
      stop.current = lang === 'en' ? playScript(source.script ?? [], done) : speakLines(source.script ?? [], lang, done);
    }
    const stopMine = stop.current;
    stopCurrent = () => { stopMine(); done(); };
    setPlaying(true);
    onPlay?.();
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button variant="secondary" size="sm" disabled={playing || noVoice || playsLeft === 0} onClick={play}>
        <IconVolume className="h-4 w-4" />
        {playing ? 'Đang phát…' : 'Nghe'}
      </Button>
      {noVoice ? (
        <span className="text-xs text-[hsl(var(--bad))]">Máy này chưa cài giọng đọc {lang === 'en' ? 'tiếng Anh' : 'tiếng Trung'} nên không nghe được câu này.</span>
      ) : (
        playsLeft !== undefined && <span className="text-xs text-soft">Còn {playsLeft} lượt nghe</span>
      )}
    </div>
  );
}

/** Tranh: ảnh trong đề, hoặc biểu tượng thay tranh ở đề mẫu. */
export function Picture({ of, mediaBase, small = false }: { of: MockOption; mediaBase: string; small?: boolean }) {
  if (of.image) {
    return (
      <img
        src={mediaBase + encodeURIComponent(of.image)}
        alt="Tranh của câu hỏi"
        className={cn('rounded-xl object-contain', small ? 'max-h-28' : 'max-h-72')}
      />
    );
  }
  return of.emoji ? <span className={cn('block leading-snug', small ? 'text-4xl' : 'text-6xl')}>{of.emoji}</span> : null;
}

/** Bài đọc. `{1}` là chỗ trống của câu thứ nhất trong nhóm, đổi thành số câu thật. */
export function Passage({ group }: { group: MockGroup }) {
  const { termFontClass } = useLanguage();
  if (!group.passage) return null;
  const text = group.passage.replace(/\{(\d+)\}/g, (all, k: string) => {
    const item = group.items[Number(k) - 1];
    return item ? `（${item.no}）` : all;
  });
  return <p className={cn('text-lg leading-loose whitespace-pre-line text-ink', termFontClass)}>{text}</p>;
}

/** Danh sách lựa chọn dùng chung của nhóm, in một lần ở đầu nhóm như đề giấy. */
export function OptionBank({ options, mediaBase }: { options: MockOption[]; mediaBase: string }) {
  const { termFontClass } = useLanguage();
  const pictures = options.every((o) => !o.text);
  return (
    <ul className={cn('gap-2', pictures ? 'grid grid-cols-2 sm:grid-cols-4' : 'space-y-2')}>
      {options.map((option, i) => (
        <li key={i} className={cn('surface-2 border-line flex gap-3 rounded-xl border px-3.5 py-2.5', pictures && 'flex-col items-center py-4')}>
          <span className="font-semibold text-accent">{letterOf(i)}</span>
          <Picture of={option} mediaBase={mediaBase} small />
          {option.text && <span className={cn('text-ink', termFontClass)}>{option.text}</span>}
        </li>
      ))}
    </ul>
  );
}
