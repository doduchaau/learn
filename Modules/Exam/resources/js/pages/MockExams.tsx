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

const levelName = (code: string) => code.replace('HSK', 'HSK ');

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
        <Panel><EmptyState title="Chưa có thi thử cho tiếng Anh" description="Phần này hiện chỉ có đề HSK tiếng Trung." /></Panel>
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
        description={`Làm trọn đề theo cấu trúc HSK 3.0, tính giờ như thi thật. Đạt khi được từ ${pass.total}/300 điểm và mỗi kỹ năng từ ${pass.skill} điểm.`}
      />

      <TabPills
        label="Cấp HSK"
        items={structures.map((s) => ({ key: s.level, label: levelName(s.level) }))}
        value={level}
        onChange={setLevel}
        className="mb-5"
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Panel>
          <PanelHeader title={`Đề ${levelName(level)}`} />
          {ofLevel.length === 0 ? (
            <EmptyState title="Chưa có đề" description="Cấp này chưa nhập đề nào." />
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
                <span className="text-sm font-semibold text-ink tabular-nums">{a.total}/300</span>
                <Badge tone={a.passed === null ? 'warn' : a.passed ? 'good' : 'bad'}>
                  {a.passed === null ? 'Chờ chấm bài viết' : a.passed ? vi.exam.passed : vi.exam.failed}
                </Badge>
                <LinkButton to={href(`mock/attempts/${a.id}/report`)} variant="secondary" size="sm">Xem kết quả</LinkButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
