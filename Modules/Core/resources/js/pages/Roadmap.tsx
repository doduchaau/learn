import { useState } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import type { Roadmap as RoadmapData, RoadmapStage } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingGauge } from '@/components/ui/RingGauge';
import { Callout } from '@/components/ui/Callout';
import { IconAward, IconCheck, IconTarget } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';

/** Cấp A2 có 25 chặng: chỉ mở quanh chặng đang học, còn lại bấm mới hiện. */
const NEARBY = 3;

export default function Roadmap({ roadmap: r }: { roadmap: RoadmapData }) {
  const { href, termFontClass, name } = useLanguage();
  const [showAll, setShowAll] = useState(false);

  const active = r.stages.find((s) => s.unseen > 0);
  const lastDay = r.stages.at(-1)?.finishOn;
  const start = Math.max(0, (active ? r.stages.indexOf(active) : r.stages.length) - 1);
  const shown = showAll ? r.stages : r.stages.slice(start, start + NEARBY + 1);
  const vocabPct = r.needed > 0 ? Math.min(100, Math.round((r.remembered / r.needed) * 100)) : 0;

  return (
    <>
      <PageHeader
        title={vi.nav.roadmap}
        description={`${name}: học theo từng chặng khoảng 50 từ, bắt đầu từ cấp vừa sức.`}
        action={<Badge tone="accent">Đang ở {r.levelLabel}</Badge>}
      />

      {!r.placed && (
        <Callout
          tone="accent"
          className="mb-4"
          action={<LinkButton to={href('placement')} size="sm">Kiểm tra đầu vào</LinkButton>}
        >
          Bạn chưa làm bài kiểm tra đầu vào, nên lộ trình đang bắt đầu từ cấp thấp nhất.
        </Callout>
      )}

      {/* Level Milestone Track */}
      <Panel className="mb-4 p-4 sm:p-5">
        <p className="mb-3 text-[11px] font-semibold tracking-wider text-soft uppercase">Toàn bộ các cấp</p>
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {r.levels.map((l) => {
            const isCurrent = l.status === 'current';
            const isBelow = l.status === 'below';
            return (
              <li
                key={l.id}
                className={cn(
                  'rounded-xl border p-3.5 transition',
                  isCurrent && 'border-accent/50 bg-accent-soft/55 shadow-xs',
                  isBelow && 'tone-good',
                  !isCurrent && !isBelow && 'surface-2 border-line opacity-80',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{l.label}</span>
                  {isCurrent && <Badge tone="accent">đang học</Badge>}
                  {isBelow && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <IconCheck className="h-3.5 w-3.5" /> đã qua
                    </span>
                  )}
                  {l.status === 'ahead' && <Badge>sắp tới</Badge>}
                  {l.status === 'empty' && <Badge>chưa có dữ liệu</Badge>}
                </div>
                <p className="mt-1.5 text-xs text-soft tabular-nums">
                  {l.status === 'empty' ? 'Chưa có từ vựng' : `Nhớ ${l.remembered}/${l.total} từ`}
                </p>
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* Level-up Readiness Gate */}
      <Panel variant="hero">
        <PanelHeader
          title={r.nextLabel ? `Để lên ${r.nextLabel}` : `Hoàn thành ${r.levelLabel}`}
          subtitle="Đủ cả hai điều kiện thì web tự chuyển cấp. Ngưỡng chỉnh được trong Cài đặt."
          icon={<IconTarget className="h-4 w-4" />}
        />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          <div className="surface border-line flex items-center gap-4 rounded-xl border p-4">
            <RingGauge
              value={r.remembered}
              max={r.needed}
              size={76}
              strokeWidth={7}
              tone={r.remembered >= r.needed && r.total > 0 ? 'good' : 'accent'}
              label={`${vocabPct}%`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-semibold text-ink">Nhớ {r.masteryThreshold}% số từ</p>
                {r.remembered >= r.needed && r.total > 0 && <Badge tone="good">Đủ</Badge>}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-soft tabular-nums">
                {r.remembered}/{r.needed} từ đã vào nhịp ôn cách ngày.
              </p>
            </div>
          </div>

          <div className="surface border-line flex items-start gap-3.5 rounded-xl border p-4">
            <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', r.examPassed ? 'tone-good border' : 'bg-accent-soft text-accent')}>
              <IconAward className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-semibold text-ink">Đạt {r.examThreshold}% bài cuối cấp</p>
                {r.examPassed && <Badge tone="good">Đạt</Badge>}
              </div>
              {r.examId ? (
                <div className="mt-1.5 space-y-2.5">
                  <p className="text-xs text-soft">
                    {r.examBest === null ? 'Chưa làm lần nào.' : `Điểm cao nhất: ${r.examBest}%.`}
                  </p>
                  <LinkButton to={href(`exam/${r.examId}`)} variant="secondary" size="sm">Làm bài cuối cấp</LinkButton>
                </div>
              ) : (
                <p className="mt-1 text-xs text-soft">Cấp này chưa có bài cuối cấp.</p>
              )}
            </div>
          </div>
        </div>
        {r.nextLabel && !r.nextReady && (
          <p className="px-5 pb-5 text-sm text-soft">
            {r.nextLabel} chưa có từ vựng trong web, nên đủ điều kiện rồi bạn vẫn ở lại {r.levelLabel}.
          </p>
        )}
      </Panel>

      {r.gapRemaining > 0 && (
        <Callout
          tone="info"
          className="mt-4"
          action={<LinkButton to={href('gap-check')} variant="secondary" size="sm">Dò từ cấp dưới</LinkButton>}
        >
          Còn <strong className="text-ink tabular-nums">{r.gapRemaining}</strong> từ cấp dưới web đang coi như bạn đã biết.
          Dò nhanh mỗi lượt 20 từ, sai từ nào thì từ đó được đưa vào học.
        </Callout>
      )}

      {/* Stages */}
      <Panel className="mt-4">
        <PanelHeader
          title={`Các chặng của ${r.levelLabel}`}
          subtitle={
            r.newPerDay === 0
              ? 'Bạn đang đặt 0 từ mới mỗi ngày nên chưa tính được ngày xong.'
              : lastDay
                ? `Học đều ${r.newPerDay} từ mới mỗi ngày thì gặp hết từ của cấp vào ngày ${fullDate(lastDay)}.`
                : 'Bạn đã gặp hết từ của cấp này.'
          }
        />
        {r.lowerFirst > 0 && (
          <p className="px-5 pb-3 text-sm text-soft">Học trước {r.lowerFirst} từ cấp dưới bạn chưa biết, rồi mới tới các chặng này.</p>
        )}
        <ol className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
          {shown.map((s) => {
            const isActive = s === active;
            const isDone = s.unseen === 0;
            return (
              <li
                key={s.number}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'rounded-2xl border p-4 transition',
                  isActive
                    ? 'border-accent/55 bg-accent-soft/45 shadow-xs'
                    : isDone
                      ? 'surface-2 border-line opacity-85'
                      : 'surface border-line',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">Chặng {s.number}</span>
                  <StageBadge stage={s} active={isActive} />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.sample.map((word, idx) => (
                    <span
                      key={`${word}-${idx}`}
                      className={cn('surface border-line rounded-lg border px-2 py-0.5 text-sm font-medium text-ink', termFontClass)}
                    >
                      {word}
                    </span>
                  ))}
                  <span className="self-center text-xs text-soft">…</span>
                </div>

                <div className="mt-3.5">
                  <ProgressBar
                    value={s.total - s.unseen}
                    max={s.total}
                    tone={isDone ? 'good' : 'accent'}
                    label={`Từ đã gặp ở chặng ${s.number}`}
                  />
                  <p className="mt-1.5 text-xs text-soft tabular-nums">
                    Đã gặp {s.total - s.unseen}/{s.total} từ, nhớ {s.remembered}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        {r.stages.length > shown.length && (
          <div className="border-line border-t px-5 py-3.5">
            <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>Xem cả {r.stages.length} chặng</Button>
          </div>
        )}
      </Panel>
    </>
  );
}

function StageBadge({ stage, active }: { stage: RoadmapStage; active: boolean }) {
  if (stage.unseen === 0) {
    return <Badge tone="good">Đã gặp hết</Badge>;
  }

  return (
    <Badge tone={active ? 'accent' : 'neutral'}>
      {active ? 'Đang học' : 'Sắp tới'}
      {stage.finishOn && ` · xong khoảng ${shortDate(stage.finishOn)}`}
    </Badge>
  );
}

/** Kèm năm vì cấp A1 ở nhịp 10 từ một ngày kéo sang năm sau. */
function fullDate(iso: string): string {
  return `${shortDate(iso)}/${iso.slice(0, 4)}`;
}
