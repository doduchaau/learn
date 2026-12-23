import { useMemo, useState } from 'react';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { levelLabeller } from '@/lib/levels';
import type { GrammarPoint, Level } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Callout } from '@/components/ui/Callout';
import { IconChevronDown } from '@/components/ui/Icons';
import { ExampleBlock } from '@/components/learn/WordDisplay';

export default function Grammar({ grammar, levels }: { grammar: GrammarPoint[]; levels: Level[] }) {
  const levelLabel = useMemo(() => levelLabeller(levels), [levels]);
  const [openId, setOpenId] = useState<number | null>(grammar[0]?.id ?? null);

  if (grammar.length === 0) {
    return (
      <Panel>
        <EmptyState title={vi.common.empty} description="Chưa nhập ngữ pháp cho ngôn ngữ này." />
      </Panel>
    );
  }

  return (
    <>
      <PageHeader
        title={vi.nav.grammar}
        description="Giải thích bằng tiếng Việt, kèm ví dụ có bản dịch."
        action={<Badge tone="accent" className="tabular-nums">{grammar.length} điểm ngữ pháp</Badge>}
      />
      <ul className="space-y-3">
        {grammar.map((g, idx) => {
          const open = openId === g.id;
          return (
            <Panel as="li" key={g.id} variant={open ? 'accent' : 'default'} className="overflow-hidden transition">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : g.id)}
                className="focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[hsl(var(--surface-2)/0.55)]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="surface-2 border-line grid h-8 w-8 shrink-0 place-items-center rounded-xl border text-xs font-semibold text-soft tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <span className="block font-semibold text-ink">{g.title}</span>
                    <span className="mt-0.5 block text-xs text-soft">{levelLabel(g.levelId)}</span>
                  </div>
                </div>
                <IconChevronDown className={cn('h-4 w-4 shrink-0 text-soft transition-transform', open && 'rotate-180 text-accent')} />
              </button>
              {open && (
                <div className="animate-card-enter border-line border-t px-5 py-5">
                  <div className="surface border-line rounded-xl border p-4">
                    <p className="text-[11px] font-semibold tracking-wider text-accent uppercase">Cách dùng</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink">{g.explanationVi}</p>
                  </div>

                  <p className="mt-4 mb-2 text-[11px] font-semibold tracking-wider text-soft uppercase">Ví dụ minh hoạ</p>
                  <ul className="space-y-2.5">
                    {g.examples.map((ex, i) => (
                      <li key={i}>
                        <ExampleBlock
                          text={ex.text}
                          reading={ex.reading}
                          translationVi={ex.translationVi}
                        />
                      </li>
                    ))}
                  </ul>
                  <Callout tone="accent" className="mt-4">
                    Mẹo: so sánh trật tự từ với tiếng Việt để ghi nhớ các cấu trúc khác biệt.
                  </Callout>
                </div>
              )}
            </Panel>
          );
        })}
      </ul>
    </>
  );
}
