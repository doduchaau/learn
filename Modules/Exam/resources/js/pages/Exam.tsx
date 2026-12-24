import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { shortDate, percent } from '@/lib/format';
import type { ExamAttempt, ExamTemplate, QuizAttempt, QuizPart } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconClipboardCheck } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';
import { ToeicQuizPanel } from '@/components/learn/ToeicQuizPanel';

const SECTION_BAR_SHADES = ['bg-accent', 'bg-accent/70', 'bg-accent/45', 'bg-accent/25'];

export default function Exam({
  templates,
  attempts,
  quiz,
}: {
  templates: ExamTemplate[];
  attempts: ExamAttempt[];
  /** Chỉ có ở tiếng Anh. */
  quiz?: { parts: QuizPart[]; sizes: number[]; attempts: QuizAttempt[] } | null;
}) {
  const { href } = useLanguage();

  return (
    <>
      <PageHeader
        title={vi.nav.exam}
        description="Bài đánh giá theo cấp, làm khi nào muốn. Có đồng hồ để tập trung, không xem đáp án giữa chừng; làm xong mới biết điểm."
      />

      {quiz && quiz.parts.length > 0 && <ToeicQuizPanel {...quiz} />}

      <div className="grid gap-4 sm:grid-cols-2">
        {templates.map((t) => {
          const totalQ = Math.max(1, t.sections.reduce((sum, s) => sum + s.questionCount, 0));
          return (
            <Panel as="li" key={t.id} variant={t.isFinal ? 'hero' : 'default'} className="flex list-none flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-ink">{t.name}</h3>
                  <p className="mt-1 text-xs text-soft tabular-nums">
                    {t.levelCode} · {t.durationMin} {vi.common.minutes} · đạt từ {t.passScore}/{t.totalScore}
                  </p>
                </div>
                <Badge tone={t.isFinal ? 'accent' : 'neutral'}>
                  {t.isFinal ? 'Tính lên cấp' : `${t.sections.length} phần`}
                </Badge>
              </div>

              {/* Thanh tỷ lệ các phần thi */}
              <div aria-hidden="true" className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full surface-3">
                {t.sections.map((s, idx) => (
                  <div
                    key={s.key}
                    style={{ width: `${(s.questionCount / totalQ) * 100}%` }}
                    className={cn('h-full', SECTION_BAR_SHADES[idx % SECTION_BAR_SHADES.length])}
                  />
                ))}
              </div>

              <ul className="surface border-line divide-line mt-3 flex-1 divide-y rounded-xl border px-3.5 text-sm text-soft">
                {t.sections.map((s) => (
                  <li key={s.key} className="flex justify-between py-2">
                    <span>{s.label}</span>
                    <span className="font-medium text-ink tabular-nums">{s.questionCount} câu · {s.durationMin}′</span>
                  </li>
                ))}
              </ul>
              <LinkButton to={href(`exam/${t.id}`)} className="mt-4" block>
                {vi.common.start}
              </LinkButton>
            </Panel>
          );
        })}
      </div>

      <Panel className="mt-6">
        <PanelHeader
          title="Lần thi gần đây"
          subtitle="Bấm vào một lần thi để xem báo cáo theo kỹ năng."
          icon={<IconClipboardCheck className="h-4 w-4" />}
          action={
            attempts.length > 0 ? (
              <Badge className="tabular-nums">
                Đạt {percent(attempts.filter((a) => a.passed).length / attempts.length)}
              </Badge>
            ) : undefined
          }
        />
        {attempts.length === 0 ? (
          <EmptyState title="Chưa thi lần nào" description="Làm một đề thử để có báo cáo điểm." />
        ) : (
          <ul className="divide-line divide-y">
            {attempts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[hsl(var(--surface-2)/0.55)]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{a.templateName}</p>
                  <p className="text-xs text-soft">{shortDate(a.finishedAt)}</p>
                </div>
                <span className="text-sm font-semibold text-ink tabular-nums">{a.score}/{a.totalScore}</span>
                <Badge tone={a.passed ? 'good' : 'bad'}>{a.passed ? vi.exam.passed : vi.exam.failed}</Badge>
                <LinkButton to={href(`exam/report/${a.id}`)} variant="secondary" size="sm">{vi.exam.report}</LinkButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
