import { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import type { Exercise, Level, PlacementAttempt } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingGauge } from '@/components/ui/RingGauge';
import { OptionButton } from '@/components/ui/OptionList';
import { SessionFrame } from '@/components/learn/SessionShell';
import { cn } from '@/lib/cn';

/**
 * Kiểm tra đầu vào: mỗi cấp ít nhất năm câu, chấm ở server rồi ghi trình độ vào hồ sơ.
 * Bỏ qua được để tự chọn cấp; làm lại lúc nào cũng được, lượt cũ vẫn giữ.
 */
export default function Placement({
  questions,
  levels,
  attempt,
  chosenLevelId,
}: {
  questions: Exercise[];
  levels: Level[];
  attempt: PlacementAttempt | null;
  chosenLevelId: number | null;
}) {
  const { href, termFontClass, nameInline } = useLanguage();
  const total = questions.length;

  // Có kết quả cũ thì hiện luôn; bấm "Làm lại" mới vào bài.
  const [taking, setTaking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [sending, setSending] = useState(false);

  const question = questions[step];
  const payload = question && question.payload.type === 'multiple_choice' ? question.payload : null;
  const suggestedId = attempt?.levelId ?? null;

  const levelById = useMemo(() => new Map(levels.map((l) => [l.id, l])), [levels]);

  function submit(all: Record<number, number | null>) {
    setSending(true);
    router.post(href('placement'), { answers: all }, {
      preserveScroll: true,
      onFinish: () => {
        setSending(false);
        setTaking(false);
        setStep(0);
        setAnswers({});
      },
    });
  }

  function answer(choice: number | null) {
    const next = { ...answers, [question.id]: choice };
    setAnswers(next);
    if (step + 1 >= total) {
      submit(next);
      return;
    }
    setStep(step + 1);
  }

  function pickLevel(levelId: number) {
    router.patch(href('placement/level'), { levelId }, {
      preserveScroll: true,
      onSuccess: () => router.visit(href('today')),
    });
  }

  if (total === 0) {
    return (
      <Panel className="p-6">
        <p className="text-sm text-soft">Chưa có câu hỏi xếp cấp cho {nameInline}.</p>
      </Panel>
    );
  }

  /* ---- Kết quả, hoặc màn tự chọn cấp ---- */
  if (!taking) {
    const chosen = chosenLevelId ? levelById.get(chosenLevelId) : undefined;
    const description = attempt
      ? `Lần gần nhất ${attempt.finishedAt}: đúng ${attempt.correct}/${attempt.total} câu.`
      : `Khoảng ${total} câu cho ${nameInline}. Có thể bỏ qua và tự chọn cấp.`;
    const scorePct = attempt && attempt.total > 0 ? Math.round((attempt.correct / attempt.total) * 100) : 0;

    return (
      <>
        <PageHeader
          title="Xếp cấp"
          description={description}
          action={chosen ? <Badge tone="accent">Đang ở {chosen.label}</Badge> : undefined}
        />

        {attempt && (
          <Panel variant="hero" className="mb-4 p-5 sm:p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <RingGauge
                value={attempt.correct}
                max={attempt.total}
                size={96}
                strokeWidth={8}
                tone="accent"
                label={`${scorePct}%`}
                sublabel={`${attempt.correct}/${attempt.total}`}
              />
              <div className="min-w-0 flex-1 text-center sm:text-left">
                {suggestedId && (
                  <p className="text-base font-semibold text-ink">
                    Đề xuất: {levelById.get(suggestedId)?.label}
                  </p>
                )}
                <p className="mt-1 text-sm text-soft">
                  Thấy chưa đúng sức thì chọn cấp khác ở danh sách bên dưới.
                </p>
              </div>
            </div>
            {attempt.byLevel.length > 0 && (
              <ul className="border-line mt-5 grid gap-3 border-t pt-4 sm:grid-cols-2">
                {attempt.byLevel.map((row) => (
                  <li key={row.levelId} className="surface border-line rounded-xl border p-3">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-ink">{levelById.get(row.levelId)?.label ?? row.code}</span>
                      <span className="text-soft tabular-nums">{row.correct}/{row.total}</span>
                    </div>
                    <ProgressBar className="mt-2" value={row.correct} max={row.total} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        <Panel>
          <PanelHeader
            title="Chọn cấp độ học"
            subtitle={!attempt && !choosing ? 'Làm bài để hệ thống xếp cấp giúp, hoặc chọn trực tiếp bên dưới.' : undefined}
          />
          <ul className="grid gap-2.5 px-5 pb-5 sm:grid-cols-2">
            {levels.map((l) => (
              <li key={l.id}>
                <Button
                  block
                  size="lg"
                  variant={l.id === (chosenLevelId ?? suggestedId) ? 'primary' : 'secondary'}
                  onClick={() => pickLevel(l.id)}
                >
                  {l.label} · {l.vocabTotal} từ
                </Button>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => { setTaking(true); setChoosing(false); }} disabled={sending}>
            {attempt ? 'Làm lại bài đánh giá' : 'Bắt đầu làm bài'}
          </Button>
          {!attempt && (
            <Button size="lg" variant="ghost" onClick={() => setChoosing(true)}>Bỏ qua, tự chọn cấp</Button>
          )}
        </div>
      </>
    );
  }

  /* ---- Đang làm bài ---- */
  if (!payload) {
    return (
      <Panel className="p-6">
        <p className="text-sm text-soft">Câu hỏi này không phải dạng trắc nghiệm.</p>
      </Panel>
    );
  }

  return (
    <SessionFrame>
      <PageHeader
        title="Kiểm tra đầu vào"
        description={`Khoảng ${total} câu cho ${nameInline}. Không biết thì bấm bỏ qua câu.`}
        action={<Badge tone="accent" className="tabular-nums">{step + 1}/{total}</Badge>}
      />
      <ProgressBar value={step} max={total} label="Tiến độ kiểm tra đầu vào" className="mb-5" />

      <Panel className="animate-card-enter p-5 sm:p-6">
        <p className={cn('py-4 text-center text-3xl font-semibold text-ink sm:text-4xl', termFontClass)}>{payload.prompt}</p>
        <ul className="mt-4 space-y-2">
          {payload.options.map((opt, i) => (
            <li key={opt}>
              <OptionButton
                letter={String.fromCharCode(65 + i)}
                disabled={sending}
                onClick={() => answer(i)}
              >
                {opt}
              </OptionButton>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mt-4 flex justify-between gap-2">
        <Button variant="ghost" onClick={() => { setTaking(false); setStep(0); setAnswers({}); }}>
          Dừng, để sau
        </Button>
        <Button variant="secondary" disabled={sending} onClick={() => answer(null)}>
          Không biết · {vi.common.next}
        </Button>
      </div>
    </SessionFrame>
  );
}
