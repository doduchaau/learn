import { useCallback, useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { clockFromSeconds } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { ExamQuestion, ExamTemplate } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { OptionButton } from '@/components/ui/OptionList';
import { SessionFrame } from '@/components/learn/SessionShell';

/**
 * Làm bài đánh giá: đồng hồ đếm ngược, chuyển câu tự do, không lộ đáp án.
 * Đề do server dựng (ExamPaper) nên chấm cũng ở server — trình duyệt chỉ gửi
 * đáp án đã chọn theo vị trí câu.
 */
export default function ExamRunner({ template, questions }: { template: ExamTemplate; questions: ExamQuestion[] }) {
  const { lang, termFontClass } = useLanguage();

  // Đáp án theo vị trí câu, đúng khoá mà server dùng để chấm.
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState((template?.durationMin ?? 0) * 60);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = useCallback(() => {
    setSending(true);
    router.post(`/${lang}/exam/${template.id}`, { answers }, { onFinish: () => setSending(false) });
  }, [answers, lang, template]);

  useEffect(() => {
    if (!template) return;
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [template]);

  const timeUp = secondsLeft === 0;

  // Hết giờ thì nộp luôn phần đã làm, không mất bài.
  useEffect(() => {
    if (timeUp && template && !sending) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  if (!template) {
    return <Panel><EmptyState title="Không tìm thấy bài đánh giá" description="Bài này không thuộc ngôn ngữ đang chọn." /></Panel>;
  }
  if (questions.length === 0) {
    return <Panel><EmptyState title="Chưa có câu hỏi" description="Cần nhập thêm dữ liệu cho cấp này." /></Panel>;
  }

  const current = questions[index];
  const payload = current.payload.type === 'multiple_choice' ? current.payload : null;
  const answeredCount = Object.keys(answers).length;
  const low = secondsLeft < 60;

  return (
    <SessionFrame wide>
      <PageHeader
        title={template.name}
        description={vi.exam.noPeeking}
        action={
          <Badge tone={low ? 'bad' : 'accent'} className="px-3 py-1 text-sm tabular-nums">
            {vi.exam.timeLeft} {clockFromSeconds(secondsLeft)}
          </Badge>
        }
      />

      <ProgressBar value={answeredCount} max={questions.length} label="Số câu đã trả lời" className="mb-5" />

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          {payload && (
            <Panel key={current.position} className="animate-card-enter p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Câu {index + 1}/{questions.length}</p>
                {current.sectionLabel && <Badge>{current.sectionLabel}</Badge>}
              </div>
              <p className={cn('mt-4 py-3 text-center text-3xl font-semibold text-ink sm:text-4xl', termFontClass)}>{payload.prompt}</p>
              <ul className="mt-5 space-y-2">
                {payload.options.map((opt, i) => (
                  <li key={opt}>
                    <OptionButton
                      letter={String.fromCharCode(65 + i)}
                      state={answers[current.position] === i ? 'selected' : 'idle'}
                      onClick={() => setAnswers((a) => ({ ...a, [current.position]: i }))}
                    >
                      {opt}
                    </OptionButton>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <div className="flex items-center gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
              Câu trước
            </Button>
            <Button variant="secondary" disabled={index === questions.length - 1} onClick={() => setIndex((i) => i + 1)}>
              {vi.common.next}
            </Button>
            <Button className="ml-auto" disabled={sending} onClick={() => setConfirming(true)}>{vi.exam.submit}</Button>
          </div>

          {confirming && (
            <Panel variant="hero" className="animate-card-enter p-5">
              <p className="text-sm font-medium text-ink">
                Nộp bài khi còn {questions.length - answeredCount} câu chưa trả lời?
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => setConfirming(false)}>{vi.common.cancel}</Button>
                <Button disabled={sending} onClick={submit}>{vi.exam.submit}</Button>
              </div>
            </Panel>
          )}
        </div>

        <Panel className="p-4 lg:sticky lg:top-21 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Bảng câu hỏi</span>
            <span className="text-soft tabular-nums">{answeredCount}/{questions.length} đã làm</span>
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Danh sách câu hỏi">
            {questions.map((q, i) => (
              <button
                key={q.position}
                type="button"
                aria-label={`Câu ${i + 1}${answers[q.position] !== undefined ? ', đã trả lời' : ''}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  'focus-ring h-8 w-8 cursor-pointer rounded-lg border text-xs font-semibold tabular-nums transition',
                  i === index && 'border-accent bg-accent text-white shadow-xs',
                  i !== index && answers[q.position] !== undefined && 'border-accent/50 bg-accent-soft text-accent',
                  i !== index && answers[q.position] === undefined && 'surface-2 border-line text-soft hover:text-ink',
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </SessionFrame>
  );
}
