import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { router, usePage } from '@inertiajs/react';
import type { Lang } from './types';
import { vi } from './i18n';

export const LANGS: Lang[] = ['zh', 'en'];
export const DEFAULT_LANG: Lang = 'zh';
const STORAGE_KEY = 'learn.activeLanguage';

export function isLang(value: unknown): value is Lang {
  return value === 'zh' || value === 'en';
}

export function readStoredLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return isLang(raw) ? raw : DEFAULT_LANG;
}

export function storeLang(lang: Lang) {
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, lang);
}

/** Đổi đoạn ngôn ngữ trong đường dẫn, giữ nguyên trang đang xem: /zh/review -> /en/review */
export function swapLangInPath(pathname: string, next: Lang): string {
  const [path, query = ''] = pathname.split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return `/${next}/today`;
  if (isLang(parts[0])) parts[0] = next;
  else parts.unshift(next);
  return '/' + parts.join('/') + (query ? `?${query}` : '');
}

export function otherLang(lang: Lang): Lang {
  return lang === 'zh' ? 'en' : 'zh';
}

export function langName(lang: Lang): string {
  return lang === 'zh' ? vi.lang.zh : vi.lang.en;
}

interface LanguageContextValue {
  lang: Lang;
  other: Lang;
  name: string;
  /** Tên để đặt giữa câu: "tiếng Trung". */
  nameInline: string;
  otherName: string;
  /** Nhãn của ô phiên âm: "Pinyin" cho tiếng Trung, "IPA" cho tiếng Anh. */
  readingLabel: string;
  /** Font cho mặt chữ — chữ Hán cần font riêng. */
  termFontClass: string;
  setLang: (next: Lang) => void;
  /** Dựng đường dẫn trong ngôn ngữ hiện tại: href('review') -> /zh/review */
  href: (path: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/** Laravel chia sẻ `lang` qua props Inertia; đây là nguồn duy nhất cho cả cây React. */
export function useSharedLang(): Lang {
  const page = usePage<{ lang?: string }>();
  const shared = page?.props?.lang;
  return isLang(shared) ? shared : DEFAULT_LANG;
}

export function LanguageProvider({ children, value }: { children: ReactNode; value?: Lang }) {
  const shared = useSharedLang();
  const { url } = usePage();
  const lang: Lang = value ?? shared;

  useEffect(() => {
    storeLang(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-lang', lang);
    }
  }, [lang]);

  const ctx = useMemo<LanguageContextValue>(() => {
    const other = otherLang(lang);
    return {
      lang,
      other,
      name: langName(lang),
      nameInline: langName(lang).replace('T', 't'),
      otherName: langName(other),
      readingLabel: lang === 'zh' ? 'Pinyin' : 'IPA',
      termFontClass: lang === 'zh' ? 'font-hanzi' : 'font-sans',
      setLang: (next) => {
        if (next === lang) return;
        storeLang(next);
        // Đường dẫn lấy từ Inertia, không lấy từ window: khớp cả khi điều hướng chưa xong.
        router.visit(swapLangInPath(url ?? `/${lang}/today`, next), { preserveScroll: true });
      },
      href: (path) => `/${lang}/${path.replace(/^\//, '')}`,
    };
  }, [lang, url]);

  return <LanguageContext.Provider value={ctx}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage phải nằm trong <LanguageProvider>');
  return ctx;
}
