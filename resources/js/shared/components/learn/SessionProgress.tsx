import { ProgressBar } from '@/components/ui/ProgressBar';
import { IconCheck } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';

export interface Stage {
  key: string;
  label: string;
  total: number;
  done: number;
}

/** Thanh tiến độ phiên học: các chặng ôn → từ mới → bài tập → lỗi sai. */
export function SessionProgress({ stages, activeKey }: { stages: Stage[]; activeKey: string }) {
  const done = stages.reduce((s, st) => s + st.done, 0);
  const total = stages.reduce((s, st) => s + st.total, 0);

  return (
    <div className="mb-5">
      <div className="mb-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
        <ul className="flex flex-wrap items-center gap-1.5">
          {stages.map((stage) => {
            const isActive = stage.key === activeKey;
            const isComplete = stage.total > 0 && stage.done === stage.total && !isActive;
            return (
              <li
                key={stage.key}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 transition',
                  isActive && 'bg-accent-soft text-accent font-semibold',
                  isComplete && 'text-soft line-through opacity-65',
                  !isActive && !isComplete && 'text-soft',
                )}
              >
                {isComplete && <IconCheck className="h-3 w-3 text-[hsl(var(--good-ink))]" />}
                <span>{stage.label}</span>
                <span className="text-[11px] tabular-nums opacity-80">{stage.done}/{stage.total}</span>
              </li>
            );
          })}
        </ul>
        <span className="shrink-0 font-medium text-soft tabular-nums">{done}/{total}</span>
      </div>
      <ProgressBar value={done} max={total} label="Tiến độ phiên học" />
    </div>
  );
}
