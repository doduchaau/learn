import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { shortDate } from '@/lib/format';
import type { QuizAttempt, QuizPart } from '@/lib/types';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FilterChip } from '@/components/ui/Tabs';
import { LinkButton } from '@/components/ui/LinkButton';

/** Chọn phần và số câu để bốc một bài ngắn từ các đề TOEIC, kèm những lượt đã làm. */
export function ToeicQuizPanel({ parts, sizes, attempts }: { parts: QuizPart[]; sizes: number[]; attempts: QuizAttempt[] }) {
  const { lang, href } = useLanguage();
  const [picked, setPicked] = useState<string[]>(parts.map((part) => part.key));
  const [size, setSize] = useState(sizes[0]);
  const [sending, setSending] = useState(false);

  const toggle = (key: string) => setPicked((all) => (all.includes(key) ? all.filter((k) => k !== key) : [...all, key]));
  const start = () => {
    setSending(true);
    router.post(`/${lang}/exam/quiz`, { parts: picked, size }, { onFinish: () => setSending(false) });
  };

  return (
    <Panel as="section" variant="hero" className="mb-6">
      <PanelHeader
        title="Luyện câu TOEIC ngẫu nhiên"
        subtitle="Trộn câu từ các đề đã nhập, ưu tiên câu bạn chưa gặp. Không giới hạn giờ; nộp bài xong có lời giải từng câu."
      />
      <div className="space-y-4 px-5 pb-5">
        <div>
          <p className="mb-2 text-sm font-medium text-ink">Phần muốn luyện</p>
          <div className="flex flex-wrap gap-2">
            {parts.map((part) => (
              <FilterChip key={part.key} pressed={picked.includes(part.key)} onClick={() => toggle(part.key)}>
                {part.label} <span className="text-xs opacity-70 tabular-nums">{part.count} câu</span>
              </FilterChip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-ink">Số câu tối đa</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((n) => (
              <FilterChip key={n} pressed={size === n} onClick={() => setSize(n)}>{`${n} câu`}</FilterChip>
            ))}
          </div>
        </div>
        <Button disabled={picked.length === 0 || sending} onClick={start}>Bắt đầu luyện</Button>
      </div>

      {attempts.length > 0 && (
        <ul aria-label="Các bài luyện gần đây" className="divide-line border-line divide-y border-t">
          {attempts.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{a.parts.map((label) => label.split(' · ')[0]).join(', ')}</p>
                <p className="text-xs text-soft">{shortDate(a.finishedAt ?? a.startedAt)}</p>
              </div>
              <span className="text-sm text-soft tabular-nums">
                {a.finishedAt ? <><strong className="text-ink">{a.correct}</strong>/{a.total} đúng</> : `Đã làm ${a.answered}/${a.total}`}
              </span>
              <LinkButton to={href(a.finishedAt ? `exam/quiz/${a.id}/report` : `exam/quiz/${a.id}`)} variant="secondary" size="sm">
                {a.finishedAt ? 'Xem lời giải' : 'Làm tiếp'}
              </LinkButton>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
