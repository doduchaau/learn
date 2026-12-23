import { useLanguage, LANGS, langName } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { percent } from '@/lib/format';
import type { DailyStat, Lang, LanguageProgress, Level } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingGauge } from '@/components/ui/RingGauge';
import { ActivityChart } from '@/components/ui/ActivityChart';
import { Badge } from '@/components/ui/Badge';
import { IconBookOpen, IconCheckBadge, IconFlame, IconSlow } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';

export default function Stats({
  stats,
  progress,
  levels,
}: {
  stats: DailyStat[];
  progress: Record<Lang, LanguageProgress>;
  levels: Level[];
}) {
  const { lang } = useLanguage();
  const p = progress[lang];

  const avgRate = stats.length ? stats.reduce((s, d) => s + d.correctRate, 0) / stats.length : 0;
  const totalMinutes = stats.reduce((s, d) => s + d.minutes, 0);
  const currentOrder = levels.find((x) => x.code === p.currentLevelCode)?.order ?? -1;

  return (
    <>
      <PageHeader title={vi.nav.stats} description="14 ngày gần nhất của ngôn ngữ đang chọn." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={vi.today.streak} value={p.streakDays} unit={vi.common.days} icon={<IconFlame className="h-4 w-4" />} tone="warn" />
        <StatTile label={vi.today.retention} value={percent(avgRate)} hint="trung bình 14 ngày" icon={<IconCheckBadge className="h-4 w-4" />} tone="good" />
        <StatTile label="Tổng thời gian" value={totalMinutes} unit={vi.common.minutes} icon={<IconSlow className="h-4 w-4" />} tone="accent" />
        <StatTile label="Từ đã học" value={p.learnedWords} unit={`/ ${p.totalWords}`} icon={<IconBookOpen className="h-4 w-4" />} tone="neutral" />
      </div>

      <Panel className="mt-4">
        <PanelHeader title="Số thẻ ôn mỗi ngày" subtitle="Bấm hoặc di chuột vào từng cột để xem chi tiết ngày." />
        <div className="px-5 pb-5">
          <ActivityChart data={stats} />
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Tiến độ theo cấp" subtitle={`Đang ở ${p.currentLevelCode}`} />
          <ul className="space-y-3.5 px-5 pb-5">
            {levels.map((l) => {
              const reached = l.code === p.currentLevelCode;
              const value = reached ? p.learnedWords : currentOrder >= 0 && l.order < currentOrder ? l.vocabTotal : 0;
              return (
                <li key={l.id}>
                  <div className="flex justify-between text-sm">
                    <span className={reached ? 'font-semibold text-accent' : 'text-soft'}>{l.label}</span>
                    <span className="text-soft tabular-nums">{value}/{l.vocabTotal}</span>
                  </div>
                  <ProgressBar className="mt-1.5" value={value} max={l.vocabTotal} label={`Tiến độ ${l.label}`} />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader title="So hai ngôn ngữ" subtitle="Tài khoản chung, tiến độ riêng." />
          <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            {LANGS.map((code) => {
              const lp = progress[code];
              const pct = lp.totalWords > 0 ? Math.round((lp.learnedWords / lp.totalWords) * 100) : 0;
              const active = code === lang;
              return (
                <li
                  key={code}
                  className={cn(
                    'flex flex-col items-center rounded-2xl border p-4 text-center',
                    active ? 'border-accent/40 bg-accent-soft/45' : 'surface-2 border-line',
                  )}
                >
                  <div className="mb-3 flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn('h-2 w-2 rounded-full', code === 'zh' ? 'bg-red-500' : 'bg-blue-500')}
                    />
                    <span className={cn('text-sm font-semibold', active ? 'text-accent' : 'text-ink')}>
                      {langName(code)}
                    </span>
                  </div>
                  <RingGauge
                    value={lp.learnedWords}
                    max={lp.totalWords}
                    size={84}
                    strokeWidth={7}
                    tone={active ? 'accent' : 'good'}
                    label={`${pct}%`}
                    sublabel={lp.currentLevelCode}
                  />
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    <Badge className="tabular-nums">{lp.dueCount} đến hạn</Badge>
                    <Badge className="tabular-nums">{lp.streakDays} ngày</Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
