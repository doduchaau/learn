import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { silentVisit } from '@/lib/silentVisit';
import { useServerFilter } from '@/lib/useServerFilter';
import { shortDate, today } from '@/lib/format';
import { router } from '@inertiajs/react';
import { levelLabeller } from '@/lib/levels';
import type { Level, Word } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SearchInput, TextInput } from '@/components/ui/Input';
import { FilterChip } from '@/components/ui/Tabs';
import { ShortcutBar } from '@/components/ui/Kbd';
import { SpeakButton } from '@/components/learn/SpeakButton';

/** Sửa tại chỗ, chưa gửi lên server — backend sẽ nhận đúng hình dạng này. */
interface Draft {
  meaningVi: string;
  reviewedAt: string | null;
}

/** Số dòng dựng một lượt. Duyệt xong dòng nào thì dòng kế phía sau tự trồi lên. */
const PAGE_SIZE = 50;

const RELOAD = ['words', 'total', 'waiting', 'pending'];

const SHORTCUTS = [
  ['↑ ↓ / j k', 'đổi dòng'],
  ['Enter', 'sửa nghĩa, Enter lần nữa để lưu'],
  ['Esc', 'bỏ sửa'],
  ['D', 'duyệt giữ nguyên nghĩa'],
  ['U', 'bỏ duyệt'],
  ['/', 'về ô tìm kiếm'],
] as const;

/**
 * Duyệt nghĩa tiếng Việt hàng loạt.
 * Nghĩa máy dịch vào đây chờ người đọc lại; làm được hết bằng bàn phím
 * nên duyệt vài trăm từ một lượt không phải rời tay khỏi phím.
 */
export default function Curate({ words, levels, total, waiting, allCount, pending: pendingOnServer }: {
  /** Vài trăm từ đầu hàng; duyệt gần hết thì tự xin tiếp. */
  words: Word[];
  levels: Level[];
  /** Số từ khớp ô tìm kiếm, và trong đó bao nhiêu từ chờ duyệt. */
  total: number;
  waiting: number;
  allCount: number;
  /** Số từ chờ duyệt của cả ngôn ngữ. */
  pending: number;
}) {
  const { lang, termFontClass, readingLabel } = useLanguage();
  const levelLabel = useMemo(() => levelLabeller(levels), [levels]);

  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [query, setQuery] = useState('');
  const [onlyUnreviewed, setOnlyUnreviewed] = useState(true);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);
  const [buffer, setBuffer] = useState('');
  const [saved, setSaved] = useState(0);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const searchRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

  const current = (w: Word): Draft => drafts[w.id] ?? { meaningVi: w.meaningVi, reviewedAt: w.reviewedAt ?? null };

  useServerFilter({ q: query.trim() }, RELOAD);

  const matched = words.filter((w) => {
    const d = current(w);
    if (onlyUnreviewed && d.reviewedAt) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return w.term.toLowerCase().includes(q) || w.reading.toLowerCase().includes(q) || d.meaningVi.toLowerCase().includes(q);
  });

  const rows = matched.slice(0, limit);
  // Số của server là lúc tải trang; trừ đi những từ vừa duyệt tại chỗ.
  const doneHere = words.filter((w) => !w.reviewedAt && current(w).reviewedAt).length
    - words.filter((w) => w.reviewedAt && !current(w).reviewedAt).length;
  const pending = pendingOnServer - doneHere;
  const matchedTotal = onlyUnreviewed ? waiting - doneHere : total;

  // Hàng sắp cạn mà server còn từ chờ thì xin loạt kế tiếp.
  const runningLow = onlyUnreviewed && doneHere > 0 && matched.length < PAGE_SIZE && matchedTotal > matched.length;
  useEffect(() => {
    if (runningLow) router.reload({ only: RELOAD, data: { q: query.trim() }, preserveUrl: true });
    // Chỉ xin khi hàng vừa cạn; đổi từ khoá đã có useServerFilter lo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runningLow]);
  const doneCount = allCount - pending;
  const index = Math.min(active, Math.max(rows.length - 1, 0));
  const word = rows[index];

  // Dòng đang chọn luôn nằm trong tầm nhìn khi di chuyển bằng phím.
  useEffect(() => {
    rowRefs.current[index]?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  /**
   * Sửa tại chỗ rồi gửi lên Laravel.
   * Giữ bản nháp trong state để bảng không nhảy chữ trong lúc chờ phản hồi;
   * `preserveState` giữ nguyên dòng đang chọn sau khi server trả về.
   */
  function patch(id: number, next: Partial<Draft>, base: Draft) {
    const draft = { ...base, ...next };
    setDrafts((d) => ({ ...d, [id]: draft }));

    router.patch(
      `/${lang}/curate/${id}`,
      { meaningVi: draft.meaningVi, reviewed: draft.reviewedAt !== null },
      // Bản nháp đã giữ trạng thái mới nên không cần kéo lại cả danh sách từ.
      silentVisit,
    );
  }

  /** Duyệt mọi dòng đang hiện trong một yêu cầu. */
  function approveVisible() {
    const waiting = rows.filter((w) => !current(w).reviewedAt);
    if (waiting.length === 0) return;

    setDrafts((d) => ({
      ...d,
      ...Object.fromEntries(waiting.map((w) => [w.id, { ...current(w), reviewedAt: today() }])),
    }));
    setSaved((n) => n + waiting.length);

    router.post(
      `/${lang}/curate/approve`,
      { ids: waiting.map((w) => w.id) },
      silentVisit,
    );
  }

  function approve(w: Word, meaning?: string) {
    const base = current(w);
    patch(w.id, { meaningVi: meaning ?? base.meaningVi, reviewedAt: today() }, base);
    setSaved((n) => n + 1);
  }

  function unapprove(w: Word) {
    const base = current(w);
    patch(w.id, { reviewedAt: null }, base);
  }

  function startEdit() {
    if (!word) return;
    setBuffer(current(word).meaningVi);
    setEditing(true);
    window.setTimeout(() => {
      editRef.current?.focus();
      editRef.current?.select();
    }, 0);
  }

  function commitEdit() {
    if (!word) return;
    approve(word, buffer.trim() || current(word).meaningVi);
    setEditing(false);
    // Duyệt xong thì nhảy sang từ kế tiếp luôn, khỏi phải bấm thêm phím.
    if (!onlyUnreviewed) setActive((i) => Math.min(i + 1, rows.length - 1));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (typing && target !== editRef.current) {
        if (e.key === 'Escape') (target as HTMLInputElement).blur();
        return;
      }
      if (editing) {
        if (e.key === 'Enter') { e.preventDefault(); commitEdit(); }
        if (e.key === 'Escape') { e.preventDefault(); setEditing(false); }
        return;
      }
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus(); return; }
      if (!word) return;

      switch (e.key) {
        case 'ArrowDown': case 'j':
          e.preventDefault(); setActive(Math.min(index + 1, rows.length - 1)); break;
        case 'ArrowUp': case 'k':
          e.preventDefault(); setActive(Math.max(index - 1, 0)); break;
        case 'Enter':
          e.preventDefault(); startEdit(); break;
        case 'd': case 'D':
          e.preventDefault(); approve(word); if (!onlyUnreviewed) setActive(Math.min(index + 1, rows.length - 1)); break;
        case 'u': case 'U':
          e.preventDefault(); unapprove(word); break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <PageHeader
        title="Duyệt nghĩa tiếng Việt"
        description="Nghĩa máy dịch vào thẳng đây. Đọc lại, sửa chỗ sai rồi duyệt — làm được hết bằng bàn phím."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={pending ? 'warn' : 'good'} className="tabular-nums">{pending} từ chờ duyệt</Badge>
            {saved > 0 && <Badge tone="good" className="tabular-nums">Đã duyệt {saved} trong phiên này</Badge>}
          </div>
        }
      />

      <Panel className="mb-4 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-soft">
          <span>Tiến độ duyệt toàn bộ</span>
          <span className="font-semibold text-ink tabular-nums">{doneCount}/{allCount} từ đã duyệt</span>
        </div>
        <ProgressBar value={doneCount} max={allCount} tone={pending === 0 ? 'good' : 'accent'} label="Tiến độ duyệt nghĩa" />

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <SearchInput
            ref={searchRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); setLimit(PAGE_SIZE); }}
            onClear={() => { setQuery(''); setActive(0); setLimit(PAGE_SIZE); }}
            placeholder="Tìm theo chữ, phiên âm hoặc nghĩa"
            aria-label="Tìm từ cần duyệt"
            className="min-w-52"
          />
          <FilterChip
            pressed={onlyUnreviewed}
            onClick={() => { setOnlyUnreviewed((v) => !v); setActive(0); setLimit(PAGE_SIZE); }}
          >
            Chỉ từ chưa duyệt
          </FilterChip>
          <Button
            variant="secondary"
            disabled={rows.length === 0}
            onClick={approveVisible}
          >
            Duyệt cả {rows.length} dòng đang xem
          </Button>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={onlyUnreviewed ? 'Không còn từ nào chờ duyệt' : vi.common.empty}
            description={onlyUnreviewed ? 'Mọi nghĩa tiếng Việt của ngôn ngữ này đã có người đọc lại.' : 'Thử bỏ bớt từ khoá tìm kiếm.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Bảng duyệt nghĩa tiếng Việt</caption>
              <thead className="surface-2 border-line border-b text-xs text-soft">
                <tr className="text-left">
                  <th scope="col" className="px-4 py-3 font-semibold">Từ</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{readingLabel}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Nghĩa tiếng Việt</th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Cấp</th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Nguồn</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {rows.map((w, i) => {
                  const d = current(w);
                  const isActive = i === index;
                  return (
                    <tr
                      key={w.id}
                      ref={(el) => { rowRefs.current[i] = el; }}
                      aria-selected={isActive}
                      onClick={(e) => {
                        // Bấm vào chính ô đang sửa thì đừng đóng nó lại.
                        if ((e.target as HTMLElement).tagName === 'INPUT') return;
                        setActive(i);
                        setEditing(false);
                      }}
                      className={cn(
                        'cursor-pointer transition-colors',
                        isActive ? 'bg-accent-soft/75' : 'hover:bg-[hsl(var(--surface-2)/0.55)]',
                      )}
                    >
                      <td className={cn('px-4 py-3 font-semibold text-ink', isActive && 'border-l-3 border-l-[hsl(var(--accent))]', termFontClass)}>
                        {w.term}
                      </td>
                      <td className="px-4 py-3 text-soft">{w.reading}</td>
                      <td className="px-4 py-3">
                        {isActive && editing ? (
                          <TextInput
                            ref={editRef}
                            value={buffer}
                            aria-label={`Sửa nghĩa của ${w.term}`}
                            onChange={(e) => setBuffer(e.target.value)}
                            onBlur={() => setEditing(false)}
                            className="h-9 border-accent"
                          />
                        ) : (
                          <span className="font-medium text-ink">{d.meaningVi}</span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3 text-soft sm:table-cell">{levelLabel(w.levelId)}</td>
                      <td className="hidden px-4 py-3 text-soft md:table-cell">{w.source ?? '—'}</td>
                      <td className="px-4 py-3">
                        {d.reviewedAt ? (
                          <Badge tone="good">Đã duyệt {shortDate(d.reviewedAt)}</Badge>
                        ) : (
                          <Badge tone="warn">{w.reported ? 'Bị báo sai' : vi.common.unreviewed}</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {matched.length > rows.length && (
        <div className="mt-3 flex items-center gap-3 text-sm text-soft">
          <span className="tabular-nums">Đang hiện {rows.length} / {matchedTotal} từ</span>
          <Button size="sm" variant="ghost" onClick={() => setLimit((n) => n + PAGE_SIZE)}>Xem thêm</Button>
        </div>
      )}

      {word && (
        <Panel variant="subtle" className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={startEdit}>Sửa nghĩa</Button>
            <Button size="sm" variant="secondary" onClick={() => approve(word)}>Duyệt giữ nguyên</Button>
            <Button size="sm" variant="ghost" onClick={() => unapprove(word)}>Bỏ duyệt</Button>
            <SpeakButton text={word.term} variant="icon" ariaLabel={`Nghe ${word.term}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-soft">
            {word.meaningEn && <span className="italic">{word.meaningEn}</span>}
            {word.extra?.traditional && word.extra.traditional !== word.term && (
              <Badge>Phồn thể: {word.extra.traditional}</Badge>
            )}
            {word.topic && <Badge>{word.topic}</Badge>}
          </div>
        </Panel>
      )}

      <ShortcutBar items={SHORTCUTS} className="mt-4" />
    </>
  );
}
