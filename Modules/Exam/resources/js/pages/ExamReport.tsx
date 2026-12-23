import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { percent, shortDate } from '@/lib/format';
import type { ExamAttempt } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingGauge } from '@/components/ui/RingGauge';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Callout } from '@/components/ui/Callout';
import { SessionFrame } from '@/components/learn/SessionShell';

/** Phần thi nào thì ôn lại bằng dạng bài tập nào; phần không có ở đây thì mở tất cả. */
const PRACTICE_OF: Record<string, string> = {
  vocabulary: 'multiple_choice', listening: 'listening', reading: 'reading', grammar: 'grammar',
};

/** Báo cáo điểm theo kỹ năng, kèm lối tắt ôn lại phần yếu nhất. */
export default function ExamReport({ attempt, levelUp }: { attempt: ExamAttempt; levelUp?: string | null }) {
  const { href } = useLanguage();

  if (!attempt) {
    return <Panel><EmptyState title="Chưa có báo cáo" description="Làm xong một đề thử sẽ có báo cáo ở đây." /></Panel>;
  }

  const weakest = [...attempt.bySection].sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
  const scorePct = attempt.totalScore > 0 ? Math.round((attempt.score / attempt.totalScore) * 100) : 0;

  return (
    <SessionFrame>
      <PageHeader
        title={vi.exam.report}
        description={`${attempt.templateName} · ${shortDate(attempt.finishedAt)}`}
        action={<Badge tone={attempt.passed ? 'good' : 'bad'}>{attempt.passed ? vi.exam.passed : vi.exam.failed}</Badge>}
      />

      {levelUp && (
        <Callout
          tone="good"
          title={`Bạn đã lên ${levelUp}.`}
          className="mb-4"
          action={<LinkButton to={href('roadmap')} variant="secondary" size="sm">{vi.nav.roadmap}</LinkButton>}
        />
      )}

      <Panel variant="hero" className="p-6 sm:p-7">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <RingGauge
            value={attempt.score}
            max={attempt.totalScore}
            size={112}
            strokeWidth={9}
            tone={attempt.passed ? 'good' : 'bad'}
            label={`${scorePct}%`}
            sublabel={attempt.passed ? vi.exam.passed : vi.exam.failed}
          />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-4xl font-semibold tracking-tight text-ink tabular-nums">
              {attempt.score} <span className="text-lg font-normal text-soft">/ {attempt.totalScore} điểm</span>
            </p>
            <p className="mt-1 text-sm text-soft">
              {attempt.passed ? 'Đạt chuẩn đánh giá cấp độ.' : 'Chưa đạt điểm chuẩn, hãy ôn lại các phần bên dưới.'}
            </p>
            <ProgressBar
              className="mt-4"
              value={attempt.score}
              max={attempt.totalScore}
              tone={attempt.passed ? 'good' : 'accent'}
              label="Điểm tổng"
            />
          </div>
        </div>
      </Panel>

      <Panel className="mt-4">
        <PanelHeader title="Điểm theo kỹ năng" subtitle="Phần thấp nhất nên ôn trước." />
        <ul className="divide-line divide-y">
          {attempt.bySection.map((s) => {
            const ratio = s.correct / s.total;
            const isWeakest = s.key === weakest.key;
            return (
              <li key={s.key} className="px-5 py-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">{s.label}</span>
                    {isWeakest && <Badge tone="warn">Cần ôn</Badge>}
                  </div>
                  <span className="text-soft tabular-nums">
                    {s.correct}/{s.total} · <strong className="text-ink">{percent(ratio)}</strong>
                  </span>
                </div>
                <ProgressBar
                  className="mt-2"
                  value={s.correct}
                  max={s.total}
                  tone={ratio >= 0.7 ? 'good' : 'accent'}
                  label={`Điểm ${s.label}`}
                />
              </li>
            );
          })}
        </ul>
      </Panel>

      <Callout
        tone="accent"
        className="mt-4"
        action={
          <div className="flex gap-2">
            <LinkButton to={href(PRACTICE_OF[weakest.key] ? `practice?dang=${PRACTICE_OF[weakest.key]}` : 'practice')} size="sm">{vi.exam.reviewWeak}</LinkButton>
            <LinkButton to={href('exam')} variant="secondary" size="sm">{vi.nav.exam}</LinkButton>
          </div>
        }
      >
        Yếu nhất: <strong className="text-ink">{weakest.label}</strong> ({percent(weakest.correct / weakest.total)}).
      </Callout>
    </SessionFrame>
  );
}
