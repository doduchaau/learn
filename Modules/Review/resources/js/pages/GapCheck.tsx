import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import type { Exercise, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { OptionButton } from '@/components/ui/OptionList';
import { SessionFrame } from '@/components/learn/SessionShell';
import { SpeakButton } from '@/components/learn/SpeakButton';
import { cn } from '@/lib/cn';

type Answers = Record<number, number | null>;

/** Dò từ cấp dưới: mỗi lượt 20 từ, chấm ở server, sai thì từ đó vào hàng từ mới. */
export default function GapCheck({
  questions,
  remaining,
  result,
}: {
  questions: Exercise[];
  remaining: number;
  result: { total: number; missed: Word[] } | null;
}) {
  const { href, termFontClass } = useLanguage();
  const [taking, setTaking] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [sending, setSending] = useState(false);

  const step = Object.keys(answers).length;
  const question = questions[step];
  const payload = question?.payload.type === 'multiple_choice' ? question.payload : null;

  function send(all: Answers) {
    setSending(true);
    router.post(href('gap-check'), { answers: all }, {
      onSuccess: () => { setTaking(false); setAnswers({}); },
      onFinish: () => setSending(false),
    });
  }

  function answer(choice: number | null) {
    const next = { ...answers, [question.id]: choice };
    setAnswers(next);
    if (Object.keys(next).length === questions.length) send(next);
  }

  if (taking && payload) {
    return (
      <SessionFrame>
        <PageHeader
          title="Dò từ cấp dưới"
          description="Không chắc thì bấm Không biết: đoán trúng thì từ đó sẽ không được dạy lại."
          action={<Badge tone="accent" className="tabular-nums">{step + 1}/{questions.length}</Badge>}
        />
        <ProgressBar value={step} max={questions.length} label="Tiến độ lượt dò" className="mb-5" />
        <Panel className="p-5 sm:p-6">
          <p className={cn('py-3 text-center text-3xl font-semibold text-ink sm:text-4xl', termFontClass)}>{payload.prompt}</p>
          <div className="mt-5 grid gap-2">
            {payload.options.map((option, i) => (
              <OptionButton key={option} centered onClick={() => answer(i)}>
                {option}
              </OptionButton>
            ))}
            <Button variant="ghost" block className="mt-1" onClick={() => answer(null)}>Không biết</Button>
          </div>
        </Panel>
        {step > 0 && (
          <Button variant="ghost" className="mt-4" onClick={() => send(answers)}>Dừng và lưu {step} câu đã làm</Button>
        )}
      </SessionFrame>
    );
  }

  // Câu cuối vừa bấm xong, hoặc gửi hỏng vì mất mạng: đáp án vẫn còn để gửi lại.
  if (taking) {
    return (
      <SessionFrame>
        <Panel className="p-6 text-center">
          <p className="mb-4 text-sm text-soft">{sending ? 'Đang chấm…' : 'Chưa gửi được bài.'}</p>
          {!sending && <Button onClick={() => send(answers)}>Gửi lại</Button>}
        </Panel>
      </SessionFrame>
    );
  }

  return (
    <SessionFrame>
      <PageHeader
        title="Dò từ cấp dưới"
        description="Tìm những từ của cấp dưới mà bạn chưa biết, để không bị hổng."
        action={<LinkButton to={href('roadmap')} variant="ghost" size="sm">Lộ trình</LinkButton>}
      />

      {result && (
        <Panel className="mb-4">
          <PanelHeader
            title={`Biết ${result.total - result.missed.length}/${result.total} từ`}
            subtitle={result.missed.length ? 'Các từ dưới đây đã vào hàng từ mới, học trước các từ khác.' : 'Không hổng từ nào ở lượt này.'}
          />
          <ul className="divide-line divide-y">
            {result.missed.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className={cn('text-base font-semibold text-ink', termFontClass)}>{w.term}</span>
                  <span className="text-xs text-soft">{w.reading}</span>
                  <span className="text-ink">{w.meaningVi}</span>
                </div>
                <SpeakButton text={w.term} variant="icon" ariaLabel={`Nghe ${w.term}`} />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel>
        {questions.length === 0 ? (
          <EmptyState
            title="Không còn từ nào cần dò"
            description="Bạn đang ở cấp thấp nhất, hoặc đã dò hết từ của các cấp dưới."
            action={<LinkButton to={href('learn')}>Học từ mới</LinkButton>}
          />
        ) : (
          <EmptyState
            title={`Còn ${remaining} từ chưa dò`}
            description={`Mỗi lượt ${questions.length} câu trắc nghiệm. Dừng lúc nào cũng được, mỗi từ chỉ hỏi một lần.`}
            action={<Button onClick={() => setTaking(true)}>{result ? 'Dò lượt tiếp' : 'Bắt đầu dò'}</Button>}
          />
        )}
      </Panel>
    </SessionFrame>
  );
}
