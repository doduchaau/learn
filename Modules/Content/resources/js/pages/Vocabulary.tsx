import { useMemo, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { levelLabeller } from '@/lib/levels';
import { useServerFilter } from '@/lib/useServerFilter';
import type { Level, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { SearchInput, SelectInput } from '@/components/ui/Input';
import { FilterChip } from '@/components/ui/Tabs';
import { IconBrush } from '@/components/ui/Icons';
import { StrokeOrder } from '@/components/learn/StrokeOrder';
import { SpeakButton } from '@/components/learn/SpeakButton';

/** Mỗi lần server chỉ gửi chừng này từ, bấm Xem thêm thì xin tiếp. */
const PAGE_SIZE = 100;

export default function Vocabulary({ words, levels, total, allCount }: {
  words: Word[];
  levels: Level[];
  /** Số từ khớp bộ lọc, gồm cả những từ chưa gửi xuống. */
  total: number;
  allCount: number;
}) {
  const { lang, href, termFontClass, readingLabel } = useLanguage();
  const levelLabel = useMemo(() => levelLabeller(levels), [levels]);

  const [query, setQuery] = useState('');
  // Chữ Hán nào đang mở bảng nét. Chỉ một từ một lúc cho đỡ rối.
  const [strokesFor, setStrokesFor] = useState<number | null>(null);
  const [levelId, setLevelId] = useState<number | 'all'>('all');
  const [onlyUnreviewed, setOnlyUnreviewed] = useState(false);

  const [limit, setLimit] = useState(PAGE_SIZE);

  useServerFilter(
    { q: query.trim(), level: levelId === 'all' ? '' : levelId, unreviewed: onlyUnreviewed ? 1 : '', limit: limit === PAGE_SIZE ? '' : limit },
    ['words', 'total'],
  );

  // Lọc ngay trên phần đã có cho có phản hồi liền tay, trong lúc chờ server gửi đủ.
  const rows = words.filter((w) => {
    if (levelId !== 'all' && w.levelId !== levelId) return false;
    if (onlyUnreviewed && w.reviewedAt) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      w.term.toLowerCase().includes(q) ||
      w.reading.toLowerCase().includes(q) ||
      w.meaningVi.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <PageHeader
        title={vi.nav.vocabulary}
        description="Tra nhanh từ đã nhập. Từ chưa duyệt nghĩa tiếng Việt có nhãn riêng để sửa dần."
        action={
          <div className="flex items-center gap-2">
            <Badge tone="accent" className="tabular-nums">{total} / {allCount} {vi.common.words}</Badge>
            <LinkButton to={href('curate')} variant="secondary" size="sm">Duyệt nghĩa hàng loạt</LinkButton>
          </div>
        }
      />

      <Panel className="mb-4 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
            onClear={() => { setQuery(''); setLimit(PAGE_SIZE); }}
            placeholder="Tìm theo chữ, phiên âm hoặc nghĩa tiếng Việt"
            aria-label="Tìm từ"
            className="min-w-52"
          />
          <SelectInput
            value={String(levelId)}
            onChange={(e) => { setLevelId(e.target.value === 'all' ? 'all' : Number(e.target.value)); setLimit(PAGE_SIZE); }}
            aria-label="Lọc theo cấp"
          >
            <option value="all">Mọi cấp</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </SelectInput>
          <FilterChip
            pressed={onlyUnreviewed}
            onClick={() => { setOnlyUnreviewed((v) => !v); setLimit(PAGE_SIZE); }}
          >
            Chỉ từ {vi.common.unreviewed.toLowerCase()}
          </FilterChip>
        </div>
      </Panel>

      {rows.length === 0 ? (
        <Panel><EmptyState title={vi.common.empty} description="Thử bỏ bớt bộ lọc." /></Panel>
      ) : (
        <Panel className="overflow-hidden">
          <ul className="divide-line divide-y">
            {rows.map((w) => (
              <li key={w.id} className="px-4 py-4 transition-colors hover:bg-[hsl(var(--surface-2)/0.55)] sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className={cn('text-xl font-semibold text-ink', termFontClass)}>{w.term}</span>
                      <span className="surface-2 border-line rounded-md border px-2 py-0.5 text-xs font-medium text-soft">
                        {w.reading}
                      </span>
                      {w.extra?.pos && (
                        <span className="text-[11px] font-medium text-soft italic">{w.extra.pos}</span>
                      )}
                      {w.extra?.traditional && w.extra.traditional !== w.term && (
                        <span className="font-hanzi text-xs text-soft">({w.extra.traditional})</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-ink">{w.meaningVi}</p>
                    {w.meaningEn && (
                      <p className="mt-0.5 text-xs text-soft italic">{w.meaningEn}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                    {!w.reviewedAt && <Badge tone="warn">{vi.common.unreviewed}</Badge>}
                    <Badge>{levelLabel(w.levelId)}</Badge>
                    {lang === 'zh' && (
                      <button
                        type="button"
                        aria-expanded={strokesFor === w.id}
                        aria-label={`Thứ tự nét của ${w.term}`}
                        onClick={() => setStrokesFor((id) => (id === w.id ? null : w.id))}
                        className={cn(
                          'focus-ring inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition',
                          strokesFor === w.id
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'surface-2 border-line text-soft hover:text-ink',
                        )}
                      >
                        <IconBrush className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Nét chữ</span>
                      </button>
                    )}
                    <SpeakButton
                      text={w.term}
                      variant="icon"
                      ariaLabel={`${vi.common.listen} ${w.term}`}
                    />
                  </div>
                </div>

                {lang === 'zh' && strokesFor === w.id && (
                  <div className="animate-card-enter surface-2 border-line mt-3.5 flex flex-wrap justify-center gap-4 rounded-2xl border p-4">
                    {[...w.term].map((char, i) => (
                      <StrokeOrder key={`${char}-${i}`} char={char} size={160} />
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {rows.length > 0 && total > words.length && (
        <div className="mt-4 text-center">
          <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Xem thêm ({total - words.length} từ nữa)
          </Button>
        </div>
      )}

      <p className="mt-3 text-xs text-soft">
        Nhãn “{readingLabel}” đổi theo ngôn ngữ đang học: pinyin cho tiếng Trung, IPA cho tiếng Anh.
      </p>
    </>
  );
}
