import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import type { MockAttempt, MockExam, MockStructure } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { TabPills } from '@/components/ui/Tabs';

const TOEIC_NAME: Record<string, string> = { 'TOEIC-LR': 'TOEIC Nghe – Đọc', 'TOEIC-SW': 'TOEIC Nói – Viết' };
const levelName = (code: string) => TOEIC_NAME[code] ?? code.replace('HSK', 'HSK ');

/** Bài Nghe – Đọc có tổng điểm; Nói và Viết thì ETS báo riêng từng phần. */
function scoreText(attempt: MockAttempt): string {
  if (attempt.levelCode === 'TOEIC-LR') return `${attempt.total}/990`;
  if (attempt.levelCode === 'TOEIC-SW') return `Nói ${attempt.scores.speaking ?? 0} · Viết ${attempt.scores.writing ?? 0}`;
  return `${attempt.total}/300`;
}

/** Chọn đề thi thử theo cấp, kèm cấu trúc đề của cấp đó. */
export default function MockExams({
  structures,
  pass,
  exams,
  running,
  attempts,
}: {
  structures: MockStructure[];
  pass: { total: number; skill: number };
  exams: MockExam[];
  /** id các đề đang làm dở. */
  running: number[];
  attempts: MockAttempt[];
}) {
  const { lang, href } = useLanguage();
  const [level, setLevel] = useState(
    exams.find((e) => running.includes(e.id))?.levelCode ?? structures[0]?.level ?? '',
  );
  const [starting, setStarting] = useState(false);
  const structure = structures.find((s) => s.level === level);

  if (!structure) {
    return (
      <>
        <PageHeader title={vi.nav.mock} />
        <Panel><EmptyState title="Chưa có thi thử" description="Ngôn ngữ này chưa có cấu trúc đề nào." /></Panel>
      </>
    );
  }

  const ofLevel = exams.filter((e) => e.levelCode === level);
  const start = (id: number) => {
    setStarting(true);
    router.post(`/${lang}/mock/${id}/start`, {}, { onFinish: () => setStarting(false) });
  };

  return (
    <>
      <PageHeader
        title={vi.nav.mock}
        description={lang === 'en'
          ? 'Đề TOEIC đủ bốn kỹ năng từ tài liệu miễn phí của ETS, tính giờ như thi thật. Nghe – Đọc thang 10–990, Nói và Viết mỗi phần thang 0–200.'
          : `Làm trọn đề theo cấu trúc HSK 3.0, tính giờ như thi thật. Đạt khi được từ ${pass.total}/300 điểm và mỗi kỹ năng từ ${pass.skill} điểm.`}
      />

      <TabPills
        label={lang === 'en' ? 'Bài thi TOEIC' : 'Cấp HSK'}
        items={structures.map((s) => ({ key: s.level, label: levelName(s.level) }))}
        value={level}
        onChange={setLevel}
        className="mb-5"
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Panel>
          <PanelHeader title={`Đề ${levelName(level)}`} />
          {ofLevel.length === 0 ? (
            <EmptyState title="Chưa có đề" description={lang === 'en' ? 'Chạy php artisan hoc:nhap-toeic để tải và nhập đề của ETS.' : 'Cấp này chưa nhập đề nào.'} />
          ) : (
            <ul className="divide-line divide-y">
              {ofLevel.map((exam) => (
                <li key={exam.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{exam.title}</p>
                    <p className="mt-0.5 text-xs text-soft tabular-nums">
                      {exam.questionCount} câu · {exam.durationMin} {vi.common.minutes}
                    </p>
                    {exam.source && <p className="mt-0.5 text-xs text-soft">Nguồn: {exam.source}</p>}
                  </div>
                  <Button disabled={starting} onClick={() => start(exam.id)}>
                    {running.includes(exam.id) ? 'Làm tiếp' : 'Vào thi'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Cấu trúc đề đầy đủ"
            subtitle={`${structure.questionCount} câu · ${structure.durationMin} ${vi.common.minutes}`}
          />
          <div className="space-y-4 px-5 pb-5">
            {structure.skills.map((skill) => (
              <section key={skill.key}>
                <h3 className="flex justify-between text-sm font-semibold text-ink">
                  <span>{skill.label}</span>
                  <span className="tabular-nums">{skill.parts.reduce((sum, p) => sum + p.count, 0)} câu</span>
                </h3>
                <ul className="divide-line mt-1 divide-y text-sm text-soft">
                  {skill.parts.map((part) => (
                    <li key={part.key} className="flex justify-between gap-3 py-1.5">
                      <span>{part.label}</span>
                      <span className="tabular-nums">{part.count}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mt-5">
        <PanelHeader title="Các lần đã thi" />
        {attempts.length === 0 ? (
          <EmptyState title="Chưa thi lần nào" description="Làm xong một đề thì kết quả nằm ở đây." />
        ) : (
          <ul className="divide-line divide-y">
            {attempts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{a.title}</p>
                  <p className="text-xs text-soft">{shortDate(a.finishedAt)}</p>
                </div>
                <span className="text-sm font-semibold text-ink tabular-nums">{scoreText(a)}</span>
                {a.waiting.length > 0 && <Badge tone="warn">{a.levelCode === 'TOEIC-SW' ? 'Chờ tự chấm' : 'Chờ chấm bài viết'}</Badge>}
                {a.passed !== null && <Badge tone={a.passed ? 'good' : 'bad'}>{a.passed ? vi.exam.passed : vi.exam.failed}</Badge>}
                <LinkButton to={href(`mock/attempts/${a.id}/report`)} variant="secondary" size="sm">Xem kết quả</LinkButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
