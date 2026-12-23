import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { playScript } from '@/lib/examVoice';
import { clockFromSeconds } from '@/lib/format';
import { beep, openMicrophone, record, recorderAvailable, uploadRecording } from '@/lib/recorder';
import { lacksVoice } from '@/lib/speech';
import { useMockAttempt, useSecondsUntil } from '@/lib/useMockAttempt';
import type { MockAnswers, MockContent, MockExam, MockGroup, MockItem, MockPart } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { inputClassName } from '@/components/ui/Input';
import { SessionFrame } from './SessionShell';
import { ToeicMaterial } from './ToeicQuestion';

interface Step {
  part: MockPart;
  group: MockGroup;
  item: MockItem;
  /** Thứ tự của câu trong phần thi. */
  position: number;
}

/** Phần Viết: đang ở chặng nào, chặng đó hết giờ lúc nào. null là chưa vào phần Viết. */
type Writing = { stage: number; ends: number } | null;

const readWriting = (key: string): Writing => {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') as Writing;
  } catch {
    return null;
  }
};

/** Phòng thi TOEIC Speaking & Writing: nói có ghi âm theo đồng hồ từng câu, rồi viết theo giờ từng phần. */
export function ToeicSpeakingWriting({
  attemptId,
  url,
  exam,
  content,
  answers: saved,
  recorded,
  secondsLeft,
}: {
  attemptId: number;
  url: string;
  exam: MockExam;
  content: MockContent;
  answers: MockAnswers;
  recorded: number[];
  secondsLeft: number;
}) {
  const storageKey = `toeic:${attemptId}`;
  const { answers, answer, submit, sending } = useMockAttempt(url, saved);

  const steps = useMemo(() => content.parts.flatMap((part) =>
    part.groups.flatMap((group) => group.items.map((item) => ({ part, group, item })))
      .map((step, position): Step => ({ ...step, position }))), [content]);
  const speaking = useMemo(() => steps.filter((s) => s.part.skill === 'speaking'), [steps]);
  // Năm câu tả tranh chung một đồng hồ và đi lại được; mỗi thư và bài luận là một chặng riêng.
  const stages = useMemo(() => steps.filter((s) => s.part.skill === 'writing').reduce<Step[][]>((all, step) => {
    const last = all.at(-1);
    if (step.part.kind === 'sentence' && last?.[0].part.key === step.part.key) last.push(step);
    else all.push([step]);
    return all;
  }, []), [steps]);

  const [spoken, setSpoken] = useState(() => speaking.filter((s) => recorded.includes(s.item.no)).length);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [microphoneError, setMicrophoneError] = useState(false);
  const [writing, setWriting] = useState<Writing>(() => readWriting(storageKey));

  useEffect(() => { if (writing) window.localStorage.setItem(storageKey, JSON.stringify(writing)); }, [storageKey, writing]);
  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const [serverDeadline] = useState(() => Date.now() + secondsLeft * 1000);
  const overall = useSecondsUntil(serverDeadline) ?? 0;
  useEffect(() => {
    if (overall === 0 && !sending) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overall === 0]);

  const enterStage = useCallback((stage: number) => {
    if (stage >= stages.length) {
      submit();
      return;
    }
    setWriting({ stage, ends: Date.now() + (stages[stage][0].part.limit ?? 600) * 1000 });
    window.scrollTo({ top: 0 });
  }, [stages, submit]);

  const next = useCallback(() => setSpoken((n) => n + 1), []);

  if (writing && writing.stage < stages.length) {
    return (
      <SessionFrame>
        <PageHeader title={exam.title} />
        <WritingStage
          key={writing.stage}
          steps={stages[writing.stage]}
          ends={writing.ends}
          exam={exam}
          answers={answers}
          last={writing.stage === stages.length - 1}
          busy={sending}
          onAnswer={answer}
          onDone={() => enterStage(writing.stage + 1)}
        />
      </SessionFrame>
    );
  }

  if (spoken >= speaking.length) {
    return (
      <SessionFrame>
        <PageHeader title={exam.title} />
        <Panel variant="hero" className="space-y-4 p-6">
          <p className="font-semibold text-ink">Xong phần Nói. Tiếp theo là phần Viết, khoảng 60 phút.</p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
            <li>Câu 1–5: viết một câu cho mỗi tranh, chung 8 phút.</li>
            <li>Câu 6–7: trả lời thư, mỗi thư 10 phút.</li>
            <li>Câu 8: bài luận nêu ý kiến, 30 phút, nên viết ít nhất 300 từ.</li>
          </ul>
          <Button onClick={() => enterStage(0)}>Bắt đầu phần Viết</Button>
        </Panel>
      </SessionFrame>
    );
  }

  if (stream) {
    const step = speaking[spoken];
    return (
      <SessionFrame>
        <PageHeader title={exam.title} />
        <ProgressBar value={spoken} max={speaking.length} label="Tiến độ phần Nói" className="mb-4" />
        <SpeakingTask key={step.item.no} step={step} exam={exam} stream={stream} url={`${url}/recordings/${step.item.no}`} onDone={next} />
      </SessionFrame>
    );
  }

  const start = () => {
    setMicrophoneError(false);
    openMicrophone().then(setStream).catch(() => setMicrophoneError(true));
  };
  return (
    <SessionFrame>
      <PageHeader title={exam.title} description="Nói khoảng 20 phút, sau đó Viết khoảng 60 phút." />
      <Panel variant="hero" className="space-y-4 p-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
          <li>Mỗi câu nói có giờ chuẩn bị rồi tự ghi âm. Nghe tiếng bíp thì bắt đầu nói.</li>
          <li>Mỗi câu chỉ nói một lần, không quay lại.</li>
          <li>Bản ghi chỉ lưu trên máy chủ của bạn. Nộp bài xong bạn nghe lại và tự chấm theo thang điểm của ETS.</li>
        </ul>
        {!recorderAvailable() && <Callout tone="bad">Trình duyệt này không ghi âm được. Hãy mở trang bằng localhost hoặc https.</Callout>}
        {lacksVoice('en') && <Callout tone="warn">Máy chưa có giọng đọc tiếng Anh, nên câu hỏi sẽ hiện bằng chữ.</Callout>}
        {microphoneError && <Callout tone="bad" role="alert">Chưa dùng được micro. Hãy cho phép micro trong trình duyệt rồi thử lại.</Callout>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={!recorderAvailable()} onClick={start}>{spoken > 0 ? `Nói tiếp từ câu ${spoken + 1}` : 'Bật micro và bắt đầu'}</Button>
          <Button variant="secondary" onClick={() => setSpoken(speaking.length)}>Bỏ phần Nói, chỉ thi Viết</Button>
        </div>
      </Panel>
    </SessionFrame>
  );
}

type Phase = 'study' | 'question' | 'prepare' | 'answer' | 'saving' | 'failed';

const PHASE_LABEL: Record<Phase, string> = {
  study: 'Đọc thông tin', question: 'Nghe câu hỏi', prepare: 'Chuẩn bị', answer: 'Đang ghi âm, hãy nói', saving: 'Đang lưu', failed: 'Chưa lưu được',
};

function SpeakingTask({ step, exam, stream, url, onDone }: {
  step: Step;
  exam: MockExam;
  stream: MediaStream;
  url: string;
  onDone: () => void;
}) {
  const { part, group, item, position } = step;
  const opening = group.items[0].no === item.no;
  const [phase, setPhase] = useState<Phase>(opening && part.study ? 'study' : 'question');
  const [ends, setEnds] = useState<number | null>(null);
  const audio = useRef<Blob | null>(null);
  const left = useSecondsUntil(ends);
  // Câu 8–10 trong bài thi thật chỉ nghe chứ không in ra; máy không đọc được thì đành hiện chữ.
  const showPrompt = part.key !== 'S4' || lacksVoice('en');

  const save = useCallback(async () => {
    setPhase('saving');
    try {
      if (audio.current) await uploadRecording(url, audio.current);
      onDone();
    } catch {
      setPhase('failed');
    }
  }, [url, onDone]);

  useEffect(() => {
    const wait = (seconds: number, then: () => void) => {
      setEnds(Date.now() + seconds * 1000);
      const id = window.setTimeout(then, seconds * 1000);
      return () => window.clearTimeout(id);
    };
    if (phase === 'study') return wait(part.study ?? 0, () => setPhase('question'));
    if (phase === 'question') {
      setEnds(null);
      const lines = [...(opening ? (group.script ?? []) : []), ...(item.script ?? [])];
      if (lines.length === 0 || lacksVoice('en')) {
        const id = window.setTimeout(() => setPhase('prepare'), lines.length === 0 ? 0 : 5000);
        return () => window.clearTimeout(id);
      }
      return playScript(lines, () => setPhase('prepare'));
    }
    if (phase === 'prepare') return wait(part.prep ?? 0, () => setPhase('answer'));
    if (phase === 'answer') {
      beep();
      const finish = record(stream);
      const cancel = wait(part.respond?.[position] ?? 30, () => {
        void finish().then((blob) => { audio.current = blob; return save(); });
      });
      return () => { cancel(); void finish(); };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-soft">{part.label}</p>
        <Badge tone={phase === 'answer' ? 'bad' : 'neutral'} className="px-3 py-1 text-sm tabular-nums">
          <span role="status">{PHASE_LABEL[phase]}</span>{left !== null && (phase === 'study' || phase === 'prepare' || phase === 'answer') ? ` · ${clockFromSeconds(left)}` : ''}
        </Badge>
      </div>
      <ToeicMaterial of={group} mediaBase={exam.mediaBase} />
      <p className="text-lg text-ink">
        <span className="mr-2 font-semibold text-accent tabular-nums">{item.no}.</span>
        {showPrompt ? item.prompt : 'Nghe câu hỏi rồi trả lời theo thông tin ở trên.'}
      </p>
      <ToeicMaterial of={item} mediaBase={exam.mediaBase} />
      {item.note && <p className="text-xs text-soft">{item.note}</p>}
      {phase === 'failed' && (
        <Callout tone="bad" role="alert" action={<Button size="sm" onClick={() => void save()}>Lưu lại</Button>}>
          Không gửi được bản ghi lên máy chủ. Bản ghi vẫn còn đây, đừng đóng trang.
        </Callout>
      )}
    </Panel>
  );
}

function WritingStage({ steps, ends, exam, answers, last, busy, onAnswer, onDone }: {
  steps: Step[];
  ends: number;
  exam: MockExam;
  answers: MockAnswers;
  last: boolean;
  busy: boolean;
  onAnswer: (no: number, value: string) => void;
  onDone: () => void;
}) {
  const [at, setAt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const left = useSecondsUntil(ends) ?? 0;
  useEffect(() => {
    if (left === 0) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0]);

  const { part, group, item } = steps[at];
  const text = String(answers[item.no] ?? '');
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  const number = item.no - 11;

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-soft">{part.label}</p>
        <Badge tone={left < 60 ? 'bad' : 'neutral'} className="px-3 py-1 text-sm tabular-nums">Còn {clockFromSeconds(left)}</Badge>
      </div>
      <ToeicMaterial of={group} mediaBase={exam.mediaBase} />
      <ToeicMaterial of={item} mediaBase={exam.mediaBase} />
      <p className="text-lg text-ink">
        <span className="mr-2 font-semibold text-accent tabular-nums">{number}.</span>
        {part.kind === 'sentence' ? <>Viết MỘT câu tả tranh, dùng cả hai từ: <strong>{item.prompt}</strong></> : item.prompt}
      </p>
      {item.note && <p className="text-xs text-soft">{item.note}</p>}
      <div>
        <textarea
          lang="en"
          spellCheck={false}
          value={text}
          maxLength={3000}
          rows={part.kind === 'sentence' ? 2 : part.minWords ? 16 : 9}
          aria-label={`Bài viết cho câu ${number}`}
          className={cn(inputClassName('h-auto py-2.5 text-base leading-relaxed'))}
          onChange={(e) => onAnswer(item.no, e.target.value)}
        />
        <p className="mt-1 text-right text-xs text-soft tabular-nums">{words}{part.minWords ? `/${part.minWords}` : ''} từ</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {steps.length > 1 && (
          <>
            <Button variant="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Câu trước</Button>
            <Button variant="secondary" disabled={at === steps.length - 1} onClick={() => setAt(at + 1)}>Câu sau</Button>
          </>
        )}
        <Button className="ml-auto" disabled={busy} onClick={() => setConfirming(true)}>{last ? 'Nộp bài' : 'Xong phần này'}</Button>
      </div>
      {confirming && (
        <Callout tone="accent" action={(
          <span className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>Huỷ</Button>
            <Button size="sm" disabled={busy} onClick={onDone}>{last ? 'Nộp ngay' : 'Đi tiếp'}</Button>
          </span>
        )}>
          {last ? 'Nộp bài thi?' : 'Sang phần sau thì không quay lại được. Đi tiếp?'}
        </Callout>
      )}
    </Panel>
  );
}
