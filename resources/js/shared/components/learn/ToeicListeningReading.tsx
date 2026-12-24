import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { playScript } from '@/lib/examVoice';
import { clockFromSeconds } from '@/lib/format';
import { lacksVoice } from '@/lib/speech';
import { useMockAttempt, useSecondsUntil } from '@/lib/useMockAttempt';
import type { MockAnswers, MockContent, MockExam, MockGroup, MockStimulus } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { SessionFrame } from './SessionShell';
import { ToeicChoice, ToeicMaterial } from './ToeicQuestion';

const READING_SECONDS = 75 * 60;
const SOUND_CHECK = [{ who: 'W-Am', text: 'This is a sound check. If you can hear this clearly, you are ready to begin.' }];

/** Chỗ đang làm dở, để tải lại trang không phải nghe lại từ đầu mà cũng không quay lui được. */
interface Progress {
  playing: number;
  /** Đoạn thứ mấy trong nhóm đang nghe, khi từng câu có băng riêng. */
  clip: number;
  /** Giây thứ mấy của file đang phát. */
  audioAt: number;
  readingEnds: number | null;
}

function readProgress(key: string): Progress {
  const empty = { playing: 0, clip: 0, audioAt: 0, readingEnds: null };
  try {
    return { ...empty, ...(JSON.parse(window.localStorage.getItem(key) ?? '{}') as Partial<Progress>) };
  } catch {
    return empty;
  }
}

/** Những đoạn phải phát của một nhóm, theo thứ tự. Nhóm có băng riêng thì băng đó đã gồm cả câu hỏi. */
function clipsOf(group: MockGroup): MockStimulus[] {
  if (group.audio) return [group];
  const clips = [group, ...group.items].filter((source) => source.audio || source.script);
  return clips.length > 0 ? clips : [{}];
}

/**
 * Phòng thi TOEIC Listening & Reading. Băng nghe chạy một mạch, mỗi câu nghe một lần, xong thì chuyển sang phần Đọc
 * 75 phút và không quay lại được phần Nghe — đúng như thi thật.
 */
export function ToeicListeningReading({
  attemptId,
  url,
  exam,
  content,
  answers: saved,
  secondsLeft,
}: {
  attemptId: number;
  url: string;
  exam: MockExam;
  content: MockContent;
  answers: MockAnswers;
  secondsLeft: number;
}) {
  const storageKey = `toeic:${attemptId}`;
  const { answers, answer, submit, sending, isDone } = useMockAttempt(url, saved);
  const [progress, setProgress] = useState(() => readProgress(storageKey));
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(progress.readingEnds === null ? progress.playing : 0);
  const [confirming, setConfirming] = useState(false);
  const [broken, setBroken] = useState(false);
  const [tries, setTries] = useState(0);
  const stopSample = useRef<() => void>(() => {});

  useEffect(() => window.localStorage.setItem(storageKey, JSON.stringify(progress)), [storageKey, progress]);

  const reading = progress.readingEnds !== null;
  const pages = useMemo(
    () => content.parts
      .filter((part) => (part.skill === 'reading') === reading)
      .flatMap((part) => part.groups.map((group) => ({ part, group }))),
    [content, reading],
  );

  const [serverDeadline] = useState(() => Date.now() + secondsLeft * 1000);
  const deadline = progress.readingEnds === null ? serverDeadline : Math.min(progress.readingEnds, serverDeadline);
  const left = useSecondsUntil(deadline) ?? 0;

  const startReading = useCallback(() => {
    setProgress((p) => ({ ...p, readingEnds: p.readingEnds ?? Date.now() + READING_SECONDS * 1000 }));
    setIndex(0);
    setConfirming(false);
    window.scrollTo({ top: 0 });
  }, []);

  // Đề có một băng chung thì phát băng đó; không thì phát lần lượt từng đoạn, đoạn nào thiếu file thì máy đọc.
  const clips = reading || content.audio ? [] : clipsOf(pages[progress.playing].group);
  const clip: MockStimulus | undefined = clips[progress.clip];
  const file = reading ? undefined : content.audio ?? clip?.audio;
  const lines = file ? undefined : clip?.script;

  const nextClip = useCallback(() => {
    setBroken(false);
    if (content.audio) {
      startReading();
    } else if (progress.clip < clips.length - 1) {
      setProgress((p) => ({ ...p, clip: p.clip + 1, audioAt: 0 }));
    } else if (progress.playing < pages.length - 1) {
      setProgress((p) => ({ ...p, playing: p.playing + 1, clip: 0, audioAt: 0 }));
      setIndex(progress.playing + 1);
    } else {
      startReading();
    }
  }, [content.audio, clips.length, pages.length, progress.clip, progress.playing, startReading]);

  useEffect(() => {
    if (!started || reading || file) return;
    return playScript(lines ?? [], nextClip);
  }, [started, reading, file, lines, nextClip]);

  useEffect(() => () => stopSample.current(), []);

  useEffect(() => {
    if (left === 0 && !sending) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0]);

  if (!reading && !started) {
    const needsVoice = !content.audio && pages.some(({ group }) => clipsOf(group).some((source) => !source.audio));
    const silent = needsVoice && lacksVoice('en');
    return (
      <SessionFrame>
        <PageHeader title={exam.title} description="Nghe 45 phút, sau đó Đọc 75 phút." />
        <Panel variant="hero" className="space-y-4 p-6">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
            <li>Băng nghe chạy liên tục và <strong>chỉ phát một lần</strong>. Không tạm dừng, không nghe lại.</li>
            <li>Hết phần Nghe sẽ tự sang phần Đọc và không quay lại được.</li>
            <li>Chọn sai không bị trừ điểm, nên đừng bỏ trống câu nào.</li>
            {needsVoice && <li>Đề này chưa có đủ băng thật: máy đọc nguyên lời thoại của ETS, giọng tuỳ trình duyệt. Edge có nhiều giọng tự nhiên nhất.</li>}
          </ul>
          {silent && (
            <Callout tone="bad" role="alert">Trình duyệt này không có giọng đọc tiếng Anh. Hãy mở bằng Edge hoặc Chrome, nếu không sẽ mất phần Nghe.</Callout>
          )}
          <div className="flex flex-wrap gap-2">
            {needsVoice && !silent && (
              <Button variant="secondary" onClick={() => { stopSample.current = playScript(SOUND_CHECK, () => {}); }}>Thử loa</Button>
            )}
            <Button onClick={() => { stopSample.current(); setStarted(true); }}>
              {progress.playing > 0 || progress.clip > 0 || progress.audioAt > 0 ? 'Nghe tiếp' : 'Bắt đầu phần Nghe'}
            </Button>
          </div>
        </Panel>
      </SessionFrame>
    );
  }

  const { part, group } = pages[Math.min(index, pages.length - 1)];
  const numbers = pages.flatMap((p) => p.group.items.map((item) => item.no));
  const doneCount = numbers.filter(isDone).length;
  const go = (next: number) => {
    setIndex(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <SessionFrame wide>
      <PageHeader title={exam.title} />
      <div className="pointer-events-none sticky top-19 z-20 mb-3 flex justify-end">
        <Badge tone={reading && left < 300 ? 'bad' : 'neutral'} className="px-3 py-1 text-sm tabular-nums shadow-xs">
          {reading ? `Phần Đọc còn ${clockFromSeconds(left)}` : `Đang nghe câu ${content.audio ? '' : range(pages[progress.playing].group.items)}`.trim()}
        </Badge>
      </div>

      {broken && !reading && (
        <Callout tone="bad" role="alert" className="mb-4" title="Không phát được băng nghe">
          <p>Kiểm tra mạng hoặc file âm thanh rồi thử lại. Bỏ qua thì không nghe lại đoạn này được nữa.</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => { setBroken(false); setTries((n) => n + 1); }}>Thử lại</Button>
            <Button size="sm" variant="secondary" onClick={nextClip}>Bỏ qua đoạn này</Button>
          </div>
        </Callout>
      )}

      {file && (
        <audio
          key={`${progress.playing}-${progress.clip}-${tries}`}
          autoPlay
          src={exam.mediaBase + encodeURIComponent(file)}
          aria-label="Băng nghe"
          onLoadedMetadata={(e) => { e.currentTarget.currentTime = progress.audioAt; }}
          onTimeUpdate={(e) => {
            const at = Math.floor(e.currentTarget.currentTime);
            if (at >= progress.audioAt + 5) setProgress((p) => ({ ...p, audioAt: at }));
          }}
          onEnded={nextClip}
          onError={() => setBroken(true)}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          <p className="text-sm font-medium text-soft">{part.label}</p>
          <Panel key={`${part.key}-${index}`} className="animate-card-enter space-y-6 p-5 sm:p-6">
            <ToeicMaterial of={group} mediaBase={exam.mediaBase} />
            {group.items.map((item) => (
              <ToeicChoice key={item.no} item={item} value={answers[item.no]} onAnswer={(value) => answer(item.no, value)} />
            ))}
          </Panel>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)}>Trang trước</Button>
            <Button variant="secondary" disabled={index === pages.length - 1} onClick={() => go(index + 1)}>Trang sau</Button>
            <Button className="ml-auto" variant={reading ? 'primary' : 'secondary'} disabled={sending} onClick={() => setConfirming(true)}>
              {reading ? 'Nộp bài' : 'Kết thúc phần Nghe'}
            </Button>
          </div>

          {confirming && (
            <Panel variant="hero" className="p-5">
              <p className="text-sm font-medium text-ink">
                {!reading
                  ? 'Dừng băng và sang phần Đọc? Bạn sẽ không quay lại phần Nghe được nữa.'
                  : doneCount === numbers.length
                    ? 'Bạn đã làm hết phần Đọc. Nộp bài?'
                    : `Phần Đọc còn ${numbers.length - doneCount} câu chưa trả lời. Vẫn nộp bài?`}
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => setConfirming(false)}>Huỷ</Button>
                <Button disabled={sending} onClick={reading ? submit : startReading}>{reading ? 'Nộp ngay' : 'Sang phần Đọc'}</Button>
              </div>
            </Panel>
          )}
        </div>

        <Panel className="p-4 lg:sticky lg:top-21 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Phiếu trả lời · {reading ? 'Đọc' : 'Nghe'}</span>
            <span className="text-soft tabular-nums">{doneCount}/{numbers.length} đã làm</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pages.flatMap((p, i) => p.group.items.map(({ no }) => (
              <button
                key={no}
                type="button"
                aria-label={`Tới câu ${no}${isDone(no) ? ', đã trả lời' : ''}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={cn(
                  'focus-ring h-8 w-9 cursor-pointer rounded-lg border text-xs font-semibold tabular-nums transition',
                  isDone(no) ? 'border-accent/50 bg-accent-soft text-accent' : 'surface-2 border-line text-soft hover:text-ink',
                  i === index && 'ring-2 ring-[hsl(var(--accent))]',
                )}
              >
                {no}
              </button>
            )))}
          </div>
        </Panel>
      </div>
    </SessionFrame>
  );
}

const range = (items: { no: number }[]) => (items.length === 1 ? `${items[0].no}` : `${items[0].no}–${items[items.length - 1].no}`);
