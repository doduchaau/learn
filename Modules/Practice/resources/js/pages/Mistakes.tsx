import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { silentVisit } from '@/lib/silentVisit';
import { shortDate } from '@/lib/format';
import type { Mistake } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { StreakPips } from '@/components/ui/StreakPips';
import { IconFlag } from '@/components/ui/Icons';

const NEEDED_STREAK = 3;

export default function Mistakes({ mistakes }: { mistakes: Mistake[] }) {
  const { lang, href } = useLanguage();
  const initial = mistakes;
  const [list, setList] = useState(initial);
  const [lastLang, setLastLang] = useState(lang);

  // Đổi ngôn ngữ thì nạp lại sổ của ngôn ngữ đó.
  if (lastLang !== lang) {
    setLastLang(lang);
    setList(initial);
  }

  /** Cộng chuỗi ở máy cho mượt, đồng thời gửi lên server để lần sau mở lại vẫn đúng. */
  function markCorrect(id: number) {
    setList((prev) =>
      prev
        .map((m) => (m.id === id ? { ...m, correctStreak: m.correctStreak + 1 } : m))
        .filter((m) => m.correctStreak < NEEDED_STREAK),
    );

    router.patch(
      `/${lang}/mistakes/${id}`,
      { correct: true },
      silentVisit,
    );
  }

  if (list.length === 0) {
    return (
      <>
        <PageHeader title={vi.nav.mistakes} />
        <Panel>
          <EmptyState
            icon={<IconFlag className="h-5 w-5" />}
            title="Sổ lỗi sai trống"
            description="Câu trả lời sai sẽ tự vào đây, và ra khỏi sổ sau 3 lần đúng liên tiếp."
            action={<LinkButton to={href('practice')} variant="secondary">{vi.nav.practice}</LinkButton>}
          />
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={vi.nav.mistakes}
        description={`Ra khỏi sổ sau ${NEEDED_STREAK} lần đúng liên tiếp.`}
        action={<Badge tone="warn" className="tabular-nums">{list.length} mục</Badge>}
      />
      <ul className="grid gap-3 lg:grid-cols-2">
        {list.map((m) => (
          <Panel as="li" key={m.id} className="flex flex-col justify-between p-4 sm:p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-semibold text-ink">{m.prompt}</p>
                <Badge>{shortDate(m.lastWrongAt)}</Badge>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <p className="tone-bad rounded-xl border px-3 py-2 text-sm">
                  <span className="block text-[10px] font-semibold uppercase opacity-75">Bạn trả lời</span>
                  <span className="font-medium">{m.yourAnswer}</span>
                </p>
                <p className="tone-good rounded-xl border px-3 py-2 text-sm">
                  <span className="block text-[10px] font-semibold uppercase opacity-75">Đáp án</span>
                  <span className="font-medium">{m.correctAnswer}</span>
                </p>
              </div>
            </div>
            <div className="border-line mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5">
              <StreakPips value={m.correctStreak} max={NEEDED_STREAK} />
              <Button size="sm" variant="secondary" onClick={() => markCorrect(m.id)}>Đã trả lời đúng</Button>
            </div>
          </Panel>
        ))}
      </ul>
    </>
  );
}
