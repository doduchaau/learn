import { useState } from 'react';
import type { MatchingPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

/** Ghép cặp: chọn một ô bên trái rồi chọn ô nghĩa tương ứng bên phải. */
export function Matching({ payload, onDone }: { payload: MatchingPayload; onDone: (correct: boolean) => void }) {
  const { termFontClass } = useLanguage();
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [errors, setErrors] = useState(0);

  const total = payload.left.length;
  const finished = matched.length === total;

  function pickRight(rightId: string) {
    if (!selected || matched.includes(rightId)) return;
    if (selected === rightId) {
      setMatched((prev) => [...prev, rightId]);
      setWrongId(null);
    } else {
      setErrors((n) => n + 1);
      setWrongId(rightId);
      window.setTimeout(() => setWrongId(null), 600);
    }
    setSelected(null);
  }

  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Ghép từ với nghĩa</p>
        <Badge tone={finished ? 'good' : 'neutral'} className="tabular-nums">
          {matched.length}/{total}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <ul className="space-y-2.5">
          {payload.left.map((item) => {
            const done = matched.includes(item.id);
            const active = selected === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={done}
                  aria-pressed={active}
                  onClick={() => setSelected(item.id)}
                  className={cn(
                    'surface border-line focus-ring w-full cursor-pointer rounded-xl border px-3 py-3 text-center transition',
                    done && 'opacity-35 cursor-default',
                    active && 'border-accent bg-accent-soft shadow-xs ring-1 ring-[hsl(var(--accent))]',
                    !done && !active && 'hover:border-accent/60 hover:bg-accent-soft/40',
                  )}
                >
                  <span className={cn('block text-base font-semibold text-ink', termFontClass)}>{item.text}</span>
                  {item.reading && <span className="mt-0.5 block text-[11px] text-soft">{item.reading}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        <ul className="space-y-2.5">
          {payload.right.map((item) => {
            const done = matched.includes(item.id);
            const isWrong = wrongId === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={done || !selected}
                  onClick={() => pickRight(item.id)}
                  className={cn(
                    'surface border-line focus-ring w-full cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-medium text-ink transition',
                    'disabled:cursor-default',
                    done && 'tone-good opacity-65',
                    isWrong && 'tone-bad animate-shake',
                    !done && !isWrong && selected && 'hover:border-accent hover:bg-accent-soft/60',
                  )}
                >
                  {item.text}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {finished && (
        <div className="animate-card-enter mt-5 space-y-3">
          <p className="text-center text-sm font-medium text-soft">
            {errors === 0 ? 'Ghép đúng hết, không sai lần nào.' : `Xong, sai ${errors} lần.`}
          </p>
          <Button block size="lg" onClick={() => onDone(errors === 0)}>{vi.common.next}</Button>
        </div>
      )}
    </Panel>
  );
}
