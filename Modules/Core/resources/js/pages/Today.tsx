import { useLanguage, otherLang, langName } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { percent } from '@/lib/format';
import type { FocusSummary, Lang, LanguageProgress, Level, PathSummary } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingGauge } from '@/components/ui/RingGauge';
import { LinkButton } from '@/components/ui/LinkButton';
import { Badge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { IconCheckBadge, IconFlame, IconMap, IconRefresh, IconSparkles, IconTarget } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';

const SESSION_STEPS = ['1. Ôn thẻ', '2. Từ mới', '3. Bài tập', '4. Lỗi sai'] as const;

export default function Today({
  progress,
  levels,
  path,
  focus,
}: {
  progress: Record<Lang, LanguageProgress>;
  levels: Level[];
  path: PathSummary;
  focus: FocusSummary;
}) {
  const { lang, href, name, nameInline } = useLanguage();
  const p = progress[lang];
  const otherCode = otherLang(lang);
  const other = progress[otherCode];
  const level = levels.find((l) => l.code === p.currentLevelCode);
  const nothingLeft = p.dueCount === 0 && p.newAvailable === 0;
  const estMinutes = Math.max(1, Math.round((p.dueCount * 8 + p.newAvailable * 25) / 60));
  const masteryPct = path.total > 0 ? Math.round((path.remembered / path.total) * 100) : 0;

  return (
    <>
      <PageHeader
        title={vi.today.greeting}
        description={vi.today.sessionOrder}
        action={<Badge tone="accent">{name} · {level?.label ?? p.currentLevelCode}</Badge>}
      />

      {path.levelUp && (
        <Callout tone="good" title={`Bạn đã lên ${path.levelUp}.`} className="mb-4">
          Từ mới giờ lấy từ cấp này. Từ cấp cũ chưa kịp học vẫn được dạy trước.
        </Callout>
      )}

      {!path.placed && (
        <Callout
          tone="accent"
          className="mb-4"
          action={<LinkButton to={href('placement')} size="sm">Kiểm tra đầu vào</LinkButton>}
        >
          Chưa rõ trình độ {nameInline} của bạn, nên từ mới đang lấy từ cấp thấp nhất.
          Làm bài kiểm tra ngắn để bắt đầu đúng sức.
        </Callout>
      )}

      {/* Hero Bento Card */}
      <Panel variant="hero" className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Phiên học {nameInline}</Badge>
              {!nothingLeft && (
                <span className="text-xs font-medium text-soft tabular-nums">
                  Khoảng {estMinutes} phút
                </span>
              )}
            </div>

            {nothingLeft ? (
              <p className="mt-3 text-base font-medium text-ink">{vi.today.allDone}</p>
            ) : (
              <p className="mt-3 text-base leading-relaxed text-soft">
                Hôm nay cần xử lý <strong className="text-ink tabular-nums">{p.dueCount}</strong> thẻ đến hạn và{' '}
                <strong className="text-ink tabular-nums">{p.newAvailable}</strong> từ mới.
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5" aria-hidden="true">
              {SESSION_STEPS.map((step) => (
                <span
                  key={step}
                  className="surface border-line rounded-lg border px-2.5 py-1 text-[11px] font-medium text-soft"
                >
                  {step}
                </span>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <LinkButton to={href('review')} size="lg">{vi.today.startSession}</LinkButton>
              <LinkButton to={href('learn')} size="lg" variant="secondary">{vi.nav.learn}</LinkButton>
              <LinkButton to={href('practice')} size="lg" variant="secondary">{vi.nav.practice}</LinkButton>
            </div>
          </div>

          <div className="surface border-line flex shrink-0 items-center gap-4 rounded-2xl border px-5 py-4 md:flex-col md:text-center">
            <RingGauge
              value={path.remembered}
              max={path.total}
              size={92}
              strokeWidth={8}
              tone={path.remembered >= path.needed && path.total > 0 ? 'good' : 'accent'}
              label={`${masteryPct}%`}
              sublabel={level?.label ?? p.currentLevelCode}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink tabular-nums">
                {path.remembered}/{path.total} từ
              </p>
              <p className="mt-0.5 text-[11px] text-soft">Mốc lên cấp: {path.needed}</p>
            </div>
          </div>
        </div>
      </Panel>

      {/* 4 Stat Tiles */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={vi.today.due}
          value={p.dueCount}
          unit={vi.common.cards}
          icon={<IconRefresh className="h-4 w-4" />}
          tone={p.dueCount > 0 ? 'warn' : 'good'}
        />
        <StatTile
          label={vi.today.newWords}
          value={p.newAvailable}
          unit={vi.common.words}
          hint="Giới hạn mỗi ngày"
          icon={<IconSparkles className="h-4 w-4" />}
          tone="accent"
        />
        <StatTile
          label={vi.today.streak}
          value={p.streakDays}
          unit={vi.common.days}
          icon={<IconFlame className="h-4 w-4" />}
          tone="warn"
        />
        <StatTile
          label={vi.today.retention}
          value={percent(p.retention)}
          hint="30 ngày gần nhất"
          icon={<IconCheckBadge className="h-4 w-4" />}
          tone="good"
        />
      </div>

      {/* 2-col Bottom Bento */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Tiến độ cấp hiện tại"
            subtitle={level?.label ?? p.currentLevelCode}
            icon={<IconMap className="h-4 w-4" />}
            action={<LinkButton to={href('roadmap')} variant="ghost" size="sm">Chi tiết</LinkButton>}
          />
          <div className="px-5 pb-5">
            <ProgressBar value={path.remembered} max={path.total} label="Tiến độ từ vựng" />
            <p className="mt-2.5 text-sm text-soft tabular-nums">
              Nhớ <strong className="text-ink">{path.remembered}</strong> {vi.common.of} {path.total} {vi.common.words} của cấp, cần {path.needed} để lên cấp
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <LinkButton to={href('roadmap')} variant="secondary" size="sm">Xem lộ trình</LinkButton>
              {path.gapRemaining > 0 && (
                <LinkButton to={href('gap-check')} variant="ghost" size="sm">
                  Dò {path.gapRemaining} từ cấp dưới
                </LinkButton>
              )}
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title={`${vi.today.otherLanguage} — ${langName(otherCode)}`}
            subtitle="Hai ngôn ngữ có lịch ôn riêng, đừng để dồn một bên."
            action={
              <span
                aria-hidden="true"
                className={cn(
                  'mt-1 inline-block h-2.5 w-2.5 rounded-full',
                  otherCode === 'zh' ? 'bg-red-500' : 'bg-blue-500',
                )}
              />
            }
          />
          <div className="px-5 pb-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-2 border-line rounded-xl border px-3.5 py-3">
                <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">{vi.today.due}</p>
                <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
                  {other.dueCount} <span className="text-xs font-normal text-soft">{vi.common.cards}</span>
                </p>
              </div>
              <div className="surface-2 border-line rounded-xl border px-3.5 py-3">
                <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">{vi.today.newWords}</p>
                <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
                  {other.newAvailable} <span className="text-xs font-normal text-soft">{vi.common.words}</span>
                </p>
              </div>
            </div>
            <LinkButton to={`/${otherCode}/today`} variant="secondary" size="sm" className="mt-4">
              {vi.lang.switchTo(langName(otherCode))}
            </LinkButton>
          </div>
        </Panel>
      </div>

      <Panel className="mt-4">
        <PanelHeader
          title="Ôn chọn lọc"
          subtitle="Ôn thêm ngoài lịch hằng ngày: thẻ đã học, kèm bài tập nếu ôn theo chủ đề."
          icon={<IconTarget className="h-4 w-4" />}
        />
        <div className="flex flex-wrap gap-2 px-5 pb-5">
          {focus.hard > 0 ? (
            <LinkButton to={href('review/focus')} size="sm">Từ khó · {focus.hard} thẻ</LinkButton>
          ) : (
            <p className="w-full text-sm text-soft">Chưa có từ khó: thẻ quên từ 2 lần trở lên sẽ hiện ở đây.</p>
          )}
          {focus.topics.map((topic) => (
            <LinkButton key={topic.name} to={href(`review/focus?topic=${encodeURIComponent(topic.name)}`)} variant="secondary" size="sm">
              {topic.name} · {topic.cards > 0 ? `${topic.cards} thẻ` : 'bài tập'}
            </LinkButton>
          ))}
        </div>
      </Panel>

      {p.mistakeCount > 0 && (
        <Callout
          tone="warn"
          className="mt-4"
          action={<LinkButton to={href('mistakes')} variant="secondary" size="sm">{vi.nav.mistakes}</LinkButton>}
        >
          Sổ lỗi sai còn <strong className="text-ink tabular-nums">{p.mistakeCount}</strong> mục chờ chữa.
        </Callout>
      )}
    </>
  );
}
