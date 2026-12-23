import { useLanguage, LANGS } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import type { Lang } from '@/lib/types';

const SHORT: Record<Lang, string> = { zh: vi.lang.zhShort, en: vi.lang.enShort };
const FULL: Record<Lang, string> = { zh: vi.lang.zh, en: vi.lang.en };
const DOT: Record<Lang, string> = { zh: 'bg-red-500', en: 'bg-blue-500' };

/**
 * Chế độ chuyển ngôn ngữ học.
 * Đổi ngôn ngữ giữ nguyên trang đang xem (/zh/review -> /en/review).
 */
export function LanguageSwitcher({ badges }: { badges?: Partial<Record<Lang, number>> }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="radiogroup"
      aria-label={vi.lang.switcherLabel}
      className="surface-2 border-line inline-flex items-center gap-1 rounded-full border p-1"
    >
      {LANGS.map((code) => {
        const active = code === lang;
        const badge = badges?.[code];
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={active ? FULL[code] : vi.lang.switchTo(FULL[code])}
            title={FULL[code]}
            onClick={() => setLang(code)}
            className={cn(
              'focus-ring relative flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition sm:px-3 sm:text-sm',
              active ? 'surface text-ink shadow-xs' : 'text-soft hover:text-ink',
            )}
          >
            <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', DOT[code], !active && 'opacity-55')} />
            <span>{SHORT[code]}</span>
            {badge ? (
              <span
                className={cn(
                  'min-w-5 rounded-full px-1 text-[11px] leading-5 font-semibold tabular-nums',
                  active ? 'bg-accent text-white' : 'surface border-line border text-soft',
                )}
              >
                {badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
