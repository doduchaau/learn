import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { shortDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { MockAnswers, MockAttempt, MockContent, MockExam, MockGroup, MockItem, MockPart, MockSkill, MockStimulus } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { FilterChip } from '@/components/ui/Tabs';
import { SessionFrame } from '@/components/learn/SessionShell';
import { ListenButton, letterOf } from '@/components/learn/MockQuestion';
import { ToeicMaterial } from '@/components/learn/ToeicQuestion';

export interface ToeicSkillSummary {
  /** Số câu đúng, hoặc tổng điểm chấm được. */
  earned: number;
  possible: number;
  max: number;
  low: number | null;
  high: number | null;
  level: string;
}

/** Bảng điểm TOEIC: điểm quy đổi từng kỹ năng, tự chấm bài nói và viết, xem lại câu sai. */
export default function ToeicReport({
  attempt,
  exam,
  skills,
  summary,
  rubrics,
  content,
  answers,
  ratings,
  correct,
}: {
  attempt: MockAttempt;
  exam: MockExam;
  skills: Record<MockSkill, string>;
  summary: Partial<Record<MockSkill, ToeicSkillSummary>>;
  rubrics: Record<string, Record<number, string>>;
  content: MockContent;
  answers: MockAnswers;
  ratings: Record<number, number[]>;
  correct: Record<number, boolean>;
}) {
  const { lang, href } = useLanguage();
  const [marks, setMarks] = useState<Record<number, (number | undefined)[]>>(ratings);
  const [saving, setSaving] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(true);

  const present = (Object.keys(summary) as MockSkill[]);
  const machine = content.parts.filter((part) => part.kind === 'choice');
  const produced = content.parts.filter((part) => part.kind !== 'choice');
  const isLr = machine.length > 0;
  const toMark = produced.flatMap((part) => part.groups.flatMap((group) => group.items.map((item) => ({ part, group, item }))))
    .filter(({ item }) => answers[item.no] !== undefined);
  const criteriaOf = (part: MockPart) => part.criteria ?? ['Điểm'];
  const allMarked = toMark.every(({ part, item }) => criteriaOf(part).every((_, i) => marks[item.no]?.[i] !== undefined));

  const rate = (part: MockPart, no: number, criterion: number, value: number) => setMarks((all) => ({
    ...all,
    [no]: criteriaOf(part).map((_, i) => (i === criterion ? value : all[no]?.[i])),
  }));

  const save = () => {
    setSaving(true);
    const scores = Object.fromEntries(toMark.map(({ item }) => [item.no, marks[item.no]]));
    router.patch(`/${lang}/mock/attempts/${attempt.id}/self-score`, { scores }, {
      preserveScroll: true, preserveState: true, onFinish: () => setSaving(false),
    });
  };

  return (
    <SessionFrame>
      <PageHeader
        title="Kết quả thi thử TOEIC"
        description={`${attempt.title} · ${shortDate(attempt.finishedAt)}`}
        action={<LinkButton to={href('mock')} variant="secondary" size="sm">Thi thử</LinkButton>}
      />

      <Panel variant="hero" className="p-6">
        {isLr && (
          <p className="text-4xl font-semibold tracking-tight text-ink tabular-nums">
            {attempt.total} <span className="text-lg font-normal text-soft">/ 990 điểm</span>
          </p>
        )}
        {attempt.waiting.length > 0 && (
          <Badge tone="warn">Còn {attempt.waiting.length} câu chờ bạn chấm</Badge>
        )}
        <ul className={cn('space-y-4', isLr && 'mt-5')}>
          {present.map((skill) => {
            const row = summary[skill]!;
            return (
              <li key={skill}>
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-ink">{skills[skill]}</span>
                  <span className="text-ink tabular-nums">
                    <strong className="text-xl">{attempt.scores[skill]}</strong> <span className="text-sm text-soft">/ {row.max}</span>
                  </span>
                </div>
                <ProgressBar value={attempt.scores[skill] ?? 0} max={row.max} label={`Điểm ${skills[skill]}`} />
                <p className="mt-1 text-xs text-soft tabular-nums">
                  {row.low !== null
                    ? `Đúng ${row.earned}/${row.possible} câu · khoảng ${row.low}–${row.high} · ${row.level}`
                    : `Chấm được ${row.earned}/${row.possible} điểm thô · ${row.level}`}
                </p>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Callout className="mt-4" title="Đây là điểm ước lượng">
        {isLr
          ? 'ETS lập bảng quy đổi riêng cho từng đề và không công bố, nên web dùng bảng tham khảo phổ biến. Điểm thật thường lệch trong khoảng ±25 mỗi phần, có thể hơn tuỳ đề.'
          : 'Bài thi thật do giám khảo ETS chấm, và ETS không công bố cách quy ra thang 200. Web lấy điểm bạn tự chấm rồi quy theo tỷ lệ.'}
      </Callout>

      {isLr && (
        <Panel className="mt-4">
          <PanelHeader title="Theo từng phần" />
          <ul className="divide-line divide-y">
            {machine.map((part) => {
              const numbers = part.groups.flatMap((g) => g.items.map((i) => i.no));
              const right = numbers.filter((no) => correct[no]).length;
              return (
                <li key={part.key} className="flex items-center gap-4 px-5 py-3">
                  <span className="min-w-0 flex-1 text-sm text-ink">{part.label}</span>
                  <ProgressBar value={right} max={numbers.length} label={part.label} className="w-24 sm:w-40" />
                  <span className="w-14 text-right text-sm text-soft tabular-nums">{right}/{numbers.length}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {toMark.length > 0 && (
        <Panel className="mt-4">
          <PanelHeader title="Tự chấm bài nói và viết" subtitle="Thang điểm tóm lược từ Scoring Guide của ETS. Chọn mức khớp nhất với bài của bạn." />
          <ul className="divide-line divide-y">
            {toMark.map(({ part, group, item }) => (
              <li key={item.no} className="space-y-3 px-5 py-5">
                <p className="text-xs text-soft">{skills[part.skill]} · {part.label}</p>
                <Asked group={group} item={item} mediaBase={exam.mediaBase} number={part.skill === 'writing' ? item.no - 11 : item.no} />
                {part.kind === 'speech' ? (
                  <audio controls preload="none" src={`/${lang}/mock/attempts/${attempt.id}/recordings/${item.no}`} aria-label={`Bản ghi câu ${item.no}`} className="w-full" />
                ) : (
                  <div className="surface-2 border-line rounded-xl border px-4 py-3">
                    <p className="text-xs text-soft">Bài của bạn</p>
                    <p className="mt-1 leading-relaxed whitespace-pre-line text-ink">{answers[item.no]}</p>
                  </div>
                )}
                {criteriaOf(part).map((criterion, i) => (
                  <div key={criterion}>
                    {part.criteria && <p className="mb-1.5 text-sm font-medium text-ink">{criterion}</p>}
                    <div className="flex flex-wrap gap-2" role="group" aria-label={`Chấm câu ${item.no}: ${criterion}`}>
                      {Array.from({ length: (part.scale ?? 0) + 1 }, (_, value) => (
                        <FilterChip key={value} pressed={marks[item.no]?.[i] === value} onClick={() => rate(part, item.no, i, value)}>
                          {String(value)}
                        </FilterChip>
                      ))}
                    </div>
                  </div>
                ))}
                <details className="text-sm">
                  <summary className="focus-ring cursor-pointer rounded text-accent">Xem mô tả từng mức điểm</summary>
                  <dl className="mt-2 space-y-1.5">
                    {Object.entries(rubrics[part.key] ?? {}).sort(([a], [b]) => Number(b) - Number(a)).map(([score, text]) => (
                      <div key={score} className="flex gap-3">
                        <dt className="font-semibold text-ink tabular-nums">{score}</dt>
                        <dd className="text-soft">{text}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <Button disabled={!allMarked || saving} onClick={save}>Lưu điểm tự chấm</Button>
          </div>
        </Panel>
      )}

      {isLr && (
        <Panel className="mt-4">
          <PanelHeader
            title="Xem lại bài làm"
            subtitle={`${Object.values(correct).filter((ok) => !ok).length} câu sai hoặc bỏ trống.`}
            action={<FilterChip pressed={onlyWrong} onClick={() => setOnlyWrong((v) => !v)}>Chỉ câu sai</FilterChip>}
          />
          <ul className="divide-line divide-y">
            {machine.flatMap((part) => part.groups.map((group) => {
              const items = group.items.filter((item) => !onlyWrong || !correct[item.no]);
              if (items.length === 0) return null;
              return (
                <li key={group.items[0].no} className="space-y-4 px-5 py-5">
                  <p className="text-xs text-soft">{part.label}</p>
                  <ToeicMaterial of={group} mediaBase={exam.mediaBase} />
                  <Heard source={group} mediaBase={exam.mediaBase} />
                  {items.map((item) => (
                    <div key={item.no} className="space-y-1.5">
                      <p className="font-medium text-ink">
                        <span className="mr-2 text-accent tabular-nums">{item.no}.</span>{item.prompt}
                      </p>
                      {/* Part 1 và 2: lời đọc nằm ở từng câu. Part 3, 4 thì chỉ là câu hỏi đọc lại, khỏi in. */}
                      {!group.script && <Heard source={item} mediaBase={exam.mediaBase} />}
                      <p className="text-sm text-soft">
                        Bạn chọn: <span className={cn('font-medium', correct[item.no] ? 'text-[hsl(var(--good))]' : 'text-[hsl(var(--bad))]')}>{chosen(item, answers[item.no])}</span>
                      </p>
                      {!correct[item.no] && (
                        <p className="text-sm text-soft">
                          Đáp án: <span className="font-medium text-[hsl(var(--good))]">{chosen(item, item.answer as number)}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </li>
              );
            }))}
          </ul>
        </Panel>
      )}
    </SessionFrame>
  );
}

function chosen(item: MockItem, value: number | string | undefined): string {
  if (typeof value !== 'number') return 'bỏ trống';
  const letter = letterOf(value);
  const text = item.options?.[value]?.text;
  return text && text !== letter ? `${letter}. ${text}` : letter;
}

function Asked({ group, item, mediaBase, number }: { group: MockGroup; item: MockItem; mediaBase: string; number: number }) {
  return (
    <>
      <ToeicMaterial of={group} mediaBase={mediaBase} />
      <ToeicMaterial of={item} mediaBase={mediaBase} />
      <p className="text-ink"><span className="mr-2 font-semibold text-accent tabular-nums">{number}.</span>{item.prompt}</p>
      {item.note && <p className="text-xs text-soft">{item.note}</p>}
    </>
  );
}

function Heard({ source, mediaBase }: { source: MockStimulus; mediaBase: string }) {
  if (!source.script) return null;
  return (
    <div className="space-y-2">
      <ListenButton source={source} mediaBase={mediaBase} />
      <div className="text-sm leading-relaxed text-ink">
        {source.script.filter((line) => line.who !== 'N').map((line, i) => (
          <p key={i}><span className="mr-1.5 text-soft">{line.who?.startsWith('W') ? 'Nữ' : 'Nam'}:</span>{line.text}</p>
        ))}
      </div>
    </div>
  );
}
