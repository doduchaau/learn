import { cn } from '@/lib/cn';

export function RingGauge({
  value,
  max = 100,
  size = 96,
  strokeWidth = 8,
  tone = 'accent',
  label,
  sublabel,
  className,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'accent' | 'good' | 'warn' | 'bad';
  label?: string;
  sublabel?: string;
  className?: string;
}) {
  const ratio = max <= 0 ? 0 : Math.min(1, Math.max(0, value / max));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const strokeColor =
    tone === 'good'
      ? 'stroke-[hsl(var(--good))]'
      : tone === 'warn'
        ? 'stroke-[hsl(var(--warn))]'
        : tone === 'bad'
          ? 'stroke-[hsl(var(--bad))]'
          : 'stroke-[hsl(var(--accent))]';

  return (
    <div
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--surface-3))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={cn('transition-[stroke-dashoffset] duration-700 ease-out', strokeColor)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-semibold tracking-tight text-ink tabular-nums">
          {label ?? `${Math.round(ratio * 100)}%`}
        </span>
        {sublabel && <span className="text-[10px] font-medium text-soft">{sublabel}</span>}
      </div>
    </div>
  );
}
