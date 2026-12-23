import { useState } from 'react';
import { percent, shortDate } from '@/lib/format';
import { cn } from '@/lib/cn';

export interface ActivityPoint {
  date: string;
  reviewCount: number;
  newCount?: number;
  correctRate?: number;
  minutes?: number;
}

type Metric = 'reviews' | 'minutes';

export function ActivityChart({
  data,
  ariaLabel = 'Biểu đồ số thẻ ôn 14 ngày gần nhất',
}: {
  data: ActivityPoint[];
  ariaLabel?: string;
}) {
  const [metric, setMetric] = useState<Metric>('reviews');
  const [selectedIndex, setSelectedIndex] = useState<number>(Math.max(0, data.length - 1));

  const values = data.map((d) => (metric === 'reviews' ? d.reviewCount : d.minutes ?? 0));
  const maxVal = Math.max(1, ...values);
  const active = data[Math.min(selectedIndex, Math.max(0, data.length - 1))];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="surface-2 border-line inline-flex rounded-xl border p-1">
          <button
            type="button"
            onClick={() => setMetric('reviews')}
            className={cn(
              'focus-ring cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition',
              metric === 'reviews' ? 'surface text-ink shadow-xs' : 'text-soft hover:text-ink',
            )}
          >
            Số thẻ ôn
          </button>
          <button
            type="button"
            onClick={() => setMetric('minutes')}
            className={cn(
              'focus-ring cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition',
              metric === 'minutes' ? 'surface text-ink shadow-xs' : 'text-soft hover:text-ink',
            )}
          >
            Phút học
          </button>
        </div>

        {active && (
          <div className="surface-2 border-line flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-1.5 text-xs tabular-nums">
            <span className="font-semibold text-ink">{shortDate(active.date)}</span>
            <span className="text-soft">{active.reviewCount} thẻ ôn</span>
            {active.newCount !== undefined && <span className="text-soft">{active.newCount} từ mới</span>}
            {active.minutes !== undefined && <span className="text-soft">{active.minutes} phút</span>}
            {active.correctRate !== undefined && (
              <span className="font-medium text-accent">{percent(active.correctRate)} đúng</span>
            )}
          </div>
        )}
      </div>

      <div className="relative pl-7">
        {/* Nhãn trục Y */}
        <div aria-hidden="true" className="pointer-events-none absolute top-1 bottom-6 left-0 flex flex-col justify-between text-[10px] text-soft tabular-nums">
          <span>{maxVal}</span>
          <span>{Math.round(maxVal / 2)}</span>
          <span>0</span>
        </div>

        {/* Đường lưới ngang nền */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-2 bottom-6 left-7 flex flex-col justify-between">
          <span className="border-line border-t border-dashed" />
          <span className="border-line border-t border-dashed" />
          <span className="border-line border-t" />
        </div>

        <div
          className="relative flex h-44 items-end gap-1.5 pt-2"
          role="img"
          aria-label={ariaLabel}
        >
          {data.map((d, idx) => {
            const val = metric === 'reviews' ? d.reviewCount : d.minutes ?? 0;
            const pct = val === 0 ? 4 : Math.max(10, (val / maxVal) * 100);
            const dateLabel = shortDate(d.date);
            const isSelected = active?.date === d.date;
            return (
              <button
                key={d.date}
                type="button"
                onMouseEnter={() => setSelectedIndex(idx)}
                onFocus={() => setSelectedIndex(idx)}
                onClick={() => setSelectedIndex(idx)}
                aria-label={`${dateLabel}: ${val} ${metric === 'reviews' ? 'thẻ' : 'phút'}`}
                className="group focus-ring flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 rounded-md"
              >
                <div className="relative flex w-full flex-1 items-end">
                  <div
                    className={cn(
                      'w-full rounded-t-lg transition-all duration-300',
                      val > 0
                        ? isSelected
                          ? 'bg-accent shadow-xs'
                          : 'bg-accent/70 group-hover:bg-accent'
                        : 'surface-3',
                    )}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={cn(
                    'text-[10px] tabular-nums transition-colors',
                    isSelected ? 'font-semibold text-accent' : 'font-medium text-soft',
                  )}
                >
                  {dateLabel.slice(0, 2)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
