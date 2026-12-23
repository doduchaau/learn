import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { RingGauge } from '@/components/ui/RingGauge';
import { PageHeader } from '@/components/PageHeader';

/** Vùng tập trung trung tâm cho các phiên học, ôn tập, làm bài tập và kiểm tra. */
export function SessionFrame({
  children,
  wide = false,
  className,
}: {
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  return <div className={cn('mx-auto', wide ? 'max-w-5xl' : 'max-w-2xl', className)}>{children}</div>;
}

export function SessionSummary({
  title,
  description,
  total,
  correct,
  wrong,
  actions,
}: {
  title: string;
  description?: string;
  total: number;
  correct: number;
  wrong: number;
  actions: ReactNode;
}) {
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;

  return (
    <SessionFrame>
      <PageHeader title={title} description={description} />
      <Panel variant="hero" className="p-6 sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <RingGauge
            value={accuracy}
            max={100}
            size={112}
            strokeWidth={9}
            tone={accuracy >= 80 ? 'good' : 'accent'}
            label={`${accuracy}%`}
            sublabel="chính xác"
          />
          <div className="grid w-full flex-1 grid-cols-3 gap-3 text-center">
            <div className="surface border-line rounded-xl border px-3 py-4">
              <p className="text-2xl font-semibold text-ink tabular-nums sm:text-3xl">{total}</p>
              <p className="mt-1 text-xs font-medium text-soft">lượt trả lời</p>
            </div>
            <div className="tone-good rounded-xl border px-3 py-4">
              <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{correct}</p>
              <p className="mt-1 text-xs font-medium opacity-85">đúng</p>
            </div>
            <div className="tone-bad rounded-xl border px-3 py-4">
              <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{wrong}</p>
              <p className="mt-1 text-xs font-medium opacity-85">sai</p>
            </div>
          </div>
        </div>
        <div className="border-line mt-6 flex flex-wrap gap-2 border-t pt-5">{actions}</div>
      </Panel>
    </SessionFrame>
  );
}
