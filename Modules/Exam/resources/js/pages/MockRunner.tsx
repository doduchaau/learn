import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { clockFromSeconds } from '@/lib/format';
import { silentVisit } from '@/lib/silentVisit';
import { cn } from '@/lib/cn';
import type { MockAnswers, MockContent, MockExam, MockGroup, MockItem, MockPart, MockSkill } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { OptionButton } from '@/components/ui/OptionList';
import { TextInput, inputClassName } from '@/components/ui/Input';
import { SessionFrame } from '@/components/learn/SessionShell';
import { ListenButton, OptionBank, Passage, Picture, letterOf } from '@/components/learn/MockQuestion';

const SKILL_LABEL: Record<MockSkill, string> = { listening: 'Nghe hiểu', reading: 'Đọc hiểu', writing: 'Viết' };
const MAX_PLAYS = 2;
const SAVE_DELAY = 800;

/**
 * Phòng thi thử. Mỗi màn hình là một nhóm câu, như một khối trên đề giấy.
 * Giờ kết thúc do server giữ; bài được lưu ngầm sau mỗi lần trả lời.
 */
export default function MockRunner({
  attemptId,
  exam,
  content,
  answers: saved,
  secondsLeft: initialSeconds,
}: {
  attemptId: number;
  exam: MockExam;
  content: MockContent;
  answers: MockAnswers;
  secondsLeft: number;
}) {
  const { lang } = useLanguage();
  const url = `/${lang}/mock/attempts/${attemptId}`;

  const pages = useMemo(
    () => content.parts.flatMap((part) => part.groups.map((group) => ({ part, group }))),
    [content],
  );
  const [answers, setAnswers] = useState<MockAnswers>(saved);
  const [index, setIndex] = useState(0);
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  // Đếm theo mốc giờ chứ không trừ dần: tab chạy nền vẫn đúng giờ.
  const [deadline] = useState(() => Date.now() + initialSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  useEffect(() => {
    const id = window.setInterval(() => setSecondsLeft(Math.max(0, Math.round((deadline - Date.now()) / 1000))), 1000);
    return () => window.clearInterval(id);
  }, [deadline]);

  const saveTimer = useRef<number | undefined>(undefined);
  const answer = useCallback((no: number, value: number | string) => setAnswers((a) => ({ ...a, [no]: value })), []);

  useEffect(() => {
    if (answers === saved || sending) return;
    saveTimer.current = window.setTimeout(() => router.patch(url, { answers }, silentVisit), SAVE_DELAY);
    return () => window.clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const submit = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    setSending(true);
    router.post(url, { answers }, { onFinish: () => setSending(false) });
  }, [answers, url]);

  const timeUp = secondsLeft === 0;
  useEffect(() => {
    if (timeUp && !sending) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  const { part, group } = pages[index];
  const isDone = (no: number) => answers[no] !== undefined && answers[no] !== '';
  const numbers = pages.flatMap((p) => p.group.items.map((i) => i.no));
  const doneCount = numbers.filter(isDone).length;
  const go = (next: number) => {
    setIndex(next);
    window.scrollTo({ top: 0 });
  };
  const listen = (key: string) => ({
    playsLeft: MAX_PLAYS - (plays[key] ?? 0),
    onPlay: () => setPlays((p) => ({ ...p, [key]: (p[key] ?? 0) + 1 })),
  });

  return (
    <SessionFrame wide>
      <PageHeader title={exam.title} />
      {/* Dính ở đầu màn hình: trang dài cuộn xuống vẫn thấy giờ. */}
      <div className="pointer-events-none sticky top-19 z-20 mb-3 flex justify-end">
        <Badge tone={secondsLeft < 300 ? 'bad' : 'neutral'} className="px-3 py-1 text-sm tabular-nums shadow-xs">
          {vi.exam.timeLeft} {clockFromSeconds(secondsLeft)}
        </Badge>
      </div>

      {/* File âm thanh cho cả phần nghe: giữ nguyên trình phát khi chuyển câu trong phần này. */}
      {content.audio && part.skill === 'listening' && (
        <audio controls src={exam.mediaBase + encodeURIComponent(content.audio)} aria-label="Băng nghe của cả phần" className="mb-4 w-full" />
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          <p className="text-sm font-medium text-soft">{SKILL_LABEL[part.skill]} · {part.label}</p>

          <Panel key={index} className="animate-card-enter space-y-5 p-5 sm:p-6">
            <Stimulus key={`g${index}`} group={group} mediaBase={exam.mediaBase} listen={listen(`g${index}`)} />
            {group.items.map((item) => (
              <Question
                key={item.no}
                part={part}
                group={group}
                item={item}
                mediaBase={exam.mediaBase}
                listen={listen(`q${item.no}`)}
                value={answers[item.no]}
                onAnswer={(value) => answer(item.no, value)}
              />
            ))}
          </Panel>

          <div className="flex items-center gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)}>Trang trước</Button>
            <Button variant="secondary" disabled={index === pages.length - 1} onClick={() => go(index + 1)}>Trang sau</Button>
            <Button className="ml-auto" disabled={sending} onClick={() => setConfirming(true)}>{vi.exam.submit}</Button>
          </div>

          {confirming && (
            <Panel variant="hero" className="p-5">
              <p className="text-sm font-medium text-ink">
                {doneCount === numbers.length
                  ? 'Bạn đã làm hết các câu. Nộp bài?'
                  : `Còn ${numbers.length - doneCount} câu chưa trả lời. Vẫn nộp bài?`}
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => setConfirming(false)}>{vi.common.cancel}</Button>
                <Button disabled={sending} onClick={submit}>Nộp ngay</Button>
              </div>
            </Panel>
          )}
        </div>

        <Panel className="p-4 lg:sticky lg:top-21 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Bảng câu hỏi</span>
            <span className="text-soft tabular-nums">{doneCount}/{numbers.length} đã làm</span>
          </div>
          {(Object.keys(SKILL_LABEL) as MockSkill[]).map((skill) => (
            <div key={skill} className="mt-3">
              <p className="mb-1.5 text-xs text-soft">{SKILL_LABEL[skill]}</p>
              <div className="flex flex-wrap gap-1.5">
                {pages.flatMap((p, i) => (p.part.skill !== skill ? [] : p.group.items.map(({ no }) => (
                  <button
                    key={no}
                    type="button"
                    aria-label={`Câu ${no}${isDone(no) ? ', đã trả lời' : ''}`}
                    aria-current={i === index}
                    onClick={() => go(i)}
                    className={cn(
                      'focus-ring h-8 w-8 cursor-pointer rounded-lg border text-xs font-semibold tabular-nums transition',
                      isDone(no) ? 'border-accent/50 bg-accent-soft text-accent' : 'surface-2 border-line text-soft hover:text-ink',
                      i === index && 'ring-2 ring-[hsl(var(--accent))]',
                    )}
                  >
                    {no}
                  </button>
                ))))}
              </div>
            </div>
          ))}
        </Panel>
      </div>
    </SessionFrame>
  );
}

interface Listening {
  playsLeft: number;
  onPlay: () => void;
}

/** Phần chung của nhóm: nút nghe, tranh, bài đọc, danh sách lựa chọn. */
function Stimulus({ group, mediaBase, listen }: { group: MockGroup; mediaBase: string; listen: Listening }) {
  return (
    <>
      <ListenButton source={group} mediaBase={mediaBase} {...listen} />
      <Picture of={group} mediaBase={mediaBase} />
      <Passage group={group} />
      {group.options && <OptionBank options={group.options} mediaBase={mediaBase} />}
    </>
  );
}

function Question({
  part,
  group,
  item,
  mediaBase,
  listen,
  value,
  onAnswer,
}: {
  part: MockPart;
  group: MockGroup;
  item: MockItem;
  mediaBase: string;
  listen: Listening;
  value: number | string | undefined;
  onAnswer: (value: number | string) => void;
}) {
  const { termFontClass } = useLanguage();
  const text = typeof value === 'string' ? value : '';
  const chars = text.replace(/\s/g, '').length;

  return (
    <section aria-label={`Câu ${item.no}`} className="space-y-3">
      <p className={cn('text-lg text-ink', termFontClass)}>
        <span className="mr-2 font-semibold text-accent tabular-nums">{item.no}.</span>
        {item.prompt}
      </p>
      <ListenButton source={item} mediaBase={mediaBase} {...listen} />
      <Picture of={item} mediaBase={mediaBase} />
      {item.passage && <Passage group={{ passage: item.passage, items: [item] }} />}

      {part.kind === 'choice' && item.options && (
        <ul className="space-y-2">
          {item.options.map((option, i) => (
            <li key={i}>
              <OptionButton letter={letterOf(i)} state={value === i ? 'selected' : 'idle'} onClick={() => onAnswer(i)}>
                <Picture of={option} mediaBase={mediaBase} small />
                <span className={cn('text-base', termFontClass)}>{option.text}</span>
              </OptionButton>
            </li>
          ))}
        </ul>
      )}

      {/* Lựa chọn dùng chung đã in ở đầu nhóm, ở đây chỉ còn chọn chữ cái. */}
      {part.kind === 'choice' && !item.options && (
        <div className="flex flex-wrap gap-2">
          {group.options?.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Câu ${item.no}: ${letterOf(i)}`}
              aria-pressed={value === i}
              onClick={() => onAnswer(i)}
              className={cn(
                'focus-ring h-10 w-12 cursor-pointer rounded-xl border text-sm font-semibold transition',
                value === i ? 'border-accent bg-accent text-white' : 'surface border-line text-ink hover:border-accent/70',
              )}
            >
              {letterOf(i)}
            </button>
          ))}
        </div>
      )}

      {part.kind === 'hanzi' && (
        <TextInput
          lang="zh"
          value={text}
          aria-label={`Chữ Hán cho câu ${item.no}`}
          placeholder="Gõ chữ Hán"
          className={cn('max-w-48 text-lg', termFontClass)}
          onChange={(e) => onAnswer(e.target.value)}
        />
      )}

      {(part.kind === 'sentence' || part.kind === 'essay') && (
        <div>
          <textarea
            lang="zh"
            value={text}
            maxLength={3000}
            rows={part.kind === 'essay' ? 10 : 2}
            aria-label={`Bài viết cho câu ${item.no}`}
            className={cn(inputClassName('h-auto py-2.5 text-lg leading-relaxed'), termFontClass)}
            onChange={(e) => onAnswer(e.target.value)}
          />
          {part.minChars && (
            <p className="mt-1 text-right text-xs text-soft tabular-nums">{chars}/{part.minChars} chữ</p>
          )}
        </div>
      )}
    </section>
  );
}
