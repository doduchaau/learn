import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { MockAnswers, MockAttempt, MockContent, MockExam, MockGroup, MockItem, MockPart, MockSkill } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { FilterChip } from '@/components/ui/Tabs';
import { SessionFrame } from '@/components/learn/SessionShell';
import { ListenButton, OptionBank, Passage, Picture, letterOf } from '@/components/learn/MockQuestion';

const SELF_SCORES = [
  { value: 0, label: 'Sai hẳn' },
  { value: 25, label: 'Nhiều lỗi' },
  { value: 50, label: 'Hiểu được' },
  { value: 75, label: 'Khá' },
  { value: 100, label: 'Tốt' },
];

const isWriting = (part: MockPart) => part.kind === 'sentence' || part.kind === 'essay';

/** Kết quả thi thử: điểm ba kỹ năng, tự chấm bài viết, xem lại từng câu. */
export default function MockReport({
  attempt,
  exam,
  skills,
  pass,
  content,
  answers,
  selfScores,
  correct,
}: {
  attempt: MockAttempt;
  exam: MockExam;
  skills: Partial<Record<MockSkill, string>>;
  pass: { total: number; skill: number };
  content: MockContent;
  answers: MockAnswers;
  selfScores: Record<number, number>;
  correct: Record<number, boolean>;
}) {
  const { lang, href } = useLanguage();
  const [marks, setMarks] = useState<Record<number, number>>(selfScores);
  const [saving, setSaving] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(true);

  const written = content.parts.filter(isWriting)
    .flatMap((part) => part.groups.flatMap((group) => group.items.map((item) => ({ group, item }))))
    .filter(({ item }) => answers[item.no] !== undefined);
  const allMarked = written.every(({ item }) => marks[item.no] !== undefined);

  const low = (Object.keys(skills) as MockSkill[]).filter((s) => (attempt.scores[s] ?? 0) < pass.skill);
  const verdict = attempt.passed === null
    ? 'Chấm xong bài viết bên dưới mới có kết quả cuối.'
    : attempt.passed
      ? 'Đủ điều kiện đạt.'
      : low.length > 0
        ? `Chưa đạt: ${low.map((s) => skills[s]).join(', ')} dưới ${pass.skill} điểm.`
        : `Chưa đạt: tổng điểm dưới ${pass.total}.`;

  const save = () => {
    setSaving(true);
    router.patch(`/${lang}/mock/attempts/${attempt.id}/self-score`, { scores: marks }, {
      preserveScroll: true, preserveState: true, onFinish: () => setSaving(false),
    });
  };

  const machineParts = content.parts.filter((p) => !isWriting(p));
  const wrongCount = Object.values(correct).filter((ok) => !ok).length;

  return (
    <SessionFrame>
      <PageHeader
        title="Kết quả thi thử"
        description={`${attempt.title} · ${shortDate(attempt.finishedAt)}`}
        action={<LinkButton to={href('mock')} variant="secondary" size="sm">{vi.nav.mock}</LinkButton>}
      />

      <Panel variant="hero" className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-4xl font-semibold tracking-tight text-ink tabular-nums">
            {attempt.total} <span className="text-lg font-normal text-soft">/ 300 điểm</span>
          </p>
          <Badge tone={attempt.passed === null ? 'warn' : attempt.passed ? 'good' : 'bad'}>
            {attempt.passed === null ? 'Chờ chấm bài viết' : attempt.passed ? vi.exam.passed : vi.exam.failed}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-soft">{verdict}</p>
        <ul className="mt-5 space-y-3">
          {(Object.keys(skills) as MockSkill[]).map((skill) => (
            <li key={skill}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium text-ink">{skills[skill]}</span>
                <span className="text-soft tabular-nums">{attempt.scores[skill]}/100</span>
              </div>
              <ProgressBar
                value={attempt.scores[skill] ?? 0}
                max={100}
                tone={(attempt.scores[skill] ?? 0) >= pass.skill ? 'good' : 'accent'}
                label={`Điểm ${skills[skill]}`}
              />
            </li>
          ))}
        </ul>
      </Panel>

      {attempt.isSample && (
        <Callout className="mt-4">Đây là đề mẫu rút gọn, mỗi phần chỉ vài câu nên điểm chưa phản ánh đúng trình độ.</Callout>
      )}

      {written.length > 0 && (
        <Panel className="mt-4">
          <PanelHeader title="Tự chấm bài viết" subtitle="So bài của bạn với bài mẫu rồi chọn mức gần nhất." />
          <ul className="divide-line divide-y">
            {written.map(({ group, item }) => (
              <li key={item.no} className="space-y-3 px-5 py-4">
                <Prompt group={group} item={item} mediaBase={exam.mediaBase} />
                <Writing title="Bài của bạn" text={String(answers[item.no])} />
                {item.sample && <Writing title="Bài mẫu" text={item.sample} />}
                <div className="flex flex-wrap gap-2" role="group" aria-label={`Tự chấm câu ${item.no}`}>
                  {SELF_SCORES.map((s) => (
                    <FilterChip
                      key={s.value}
                      pressed={marks[item.no] === s.value}
                      onClick={() => setMarks((m) => ({ ...m, [item.no]: s.value }))}
                    >
                      {s.label}
                    </FilterChip>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <Button disabled={!allMarked || saving} onClick={save}>Lưu điểm bài viết</Button>
          </div>
        </Panel>
      )}

      <Panel className="mt-4">
        <PanelHeader
          title="Xem lại bài làm"
          subtitle={wrongCount === 0 ? 'Không sai câu nào.' : `${wrongCount} câu sai hoặc bỏ trống.`}
          action={<FilterChip pressed={onlyWrong} onClick={() => setOnlyWrong((v) => !v)}>Chỉ câu sai</FilterChip>}
        />
        <ul className="divide-line divide-y">
          {machineParts.flatMap((part) => part.groups.map((group) => {
            const items = group.items.filter((item) => !onlyWrong || !correct[item.no]);
            if (items.length === 0) return null;
            return (
              <li key={`${part.key}-${group.items[0].no}`} className="space-y-4 px-5 py-4">
                <p className="text-xs text-soft">{skills[part.skill]} · {part.label}</p>
                <Heard source={group} mediaBase={exam.mediaBase} />
                <Picture of={group} mediaBase={exam.mediaBase} />
                <Passage group={group} />
                {group.options && <OptionBank options={group.options} mediaBase={exam.mediaBase} />}
                {items.map((item) => (
                  <Reviewed
                    key={item.no}
                    part={part}
                    group={group}
                    item={item}
                    mediaBase={exam.mediaBase}
                    chosen={answers[item.no]}
                    ok={correct[item.no]}
                  />
                ))}
              </li>
            );
          }))}
        </ul>
      </Panel>
    </SessionFrame>
  );
}

function Prompt({ group, item, mediaBase }: { group: MockGroup; item: MockItem; mediaBase: string }) {
  const { termFontClass } = useLanguage();
  return (
    <>
      <p className={cn('text-lg text-ink', termFontClass)}>
        <span className="mr-2 font-semibold text-accent tabular-nums">{item.no}.</span>
        {item.prompt}
      </p>
      <Picture of={group} mediaBase={mediaBase} />
      <Picture of={item} mediaBase={mediaBase} />
      <Passage group={group} />
      {item.passage && <Passage group={{ passage: item.passage, items: [item] }} />}
    </>
  );
}

function Writing({ title, text }: { title: string; text: string }) {
  const { termFontClass } = useLanguage();
  return (
    <div className="surface-2 border-line rounded-xl border px-4 py-3">
      <p className="text-xs text-soft">{title}</p>
      <p className={cn('mt-1 leading-relaxed whitespace-pre-line text-ink', termFontClass)}>{text}</p>
    </div>
  );
}

/** Lời thoại của câu nghe, giờ mới hiện ra để đối chiếu. */
function Heard({ source, mediaBase }: { source: MockGroup | MockItem; mediaBase: string }) {
  const { termFontClass } = useLanguage();
  return (
    <>
      <ListenButton source={source} mediaBase={mediaBase} />
      {source.script && (
        <div className={cn('leading-relaxed text-ink', termFontClass)}>
          {source.script.map((line, i) => <p key={i}>{line.who && `${line.who}：`}{line.text}</p>)}
        </div>
      )}
    </>
  );
}

function Reviewed({
  part,
  group,
  item,
  mediaBase,
  chosen,
  ok,
}: {
  part: MockPart;
  group: MockGroup;
  item: MockItem;
  mediaBase: string;
  chosen: number | string | undefined;
  ok: boolean;
}) {
  const { termFontClass } = useLanguage();
  const options = item.options ?? group.options ?? [];
  const show = (index: number) => `${letterOf(index)}${options[index]?.text ? `. ${options[index].text}` : ''}`;
  const mine = chosen === undefined ? 'bỏ trống' : typeof chosen === 'number' ? show(chosen) : chosen;
  const right = part.kind === 'hanzi' ? (item.answer as string[]).join(' / ') : show(item.answer as number);

  return (
    <div className="space-y-2">
      <p className={cn('text-lg text-ink', termFontClass)}>
        <span className="mr-2 font-semibold text-accent tabular-nums">{item.no}.</span>
        {item.prompt}
      </p>
      <Heard source={item} mediaBase={mediaBase} />
      <Picture of={item} mediaBase={mediaBase} />
      {item.passage && <Passage group={{ passage: item.passage, items: [item] }} />}
      {item.options?.some((o) => !o.text) && <OptionBank options={item.options} mediaBase={mediaBase} />}
      <p className="text-sm">
        <span className="text-soft">Bạn chọn: </span>
        <span className={cn('font-medium', termFontClass, ok ? 'text-[hsl(var(--good))]' : 'text-[hsl(var(--bad))]')}>{mine}</span>
      </p>
      {!ok && (
        <p className="text-sm">
          <span className="text-soft">Đáp án: </span>
          <span className={cn('font-medium text-[hsl(var(--good))]', termFontClass)}>{right}</span>
        </p>
      )}
      {item.explain && <p className="text-sm text-soft">{item.explain}</p>}
    </div>
  );
}
