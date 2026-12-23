import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { AppShell } from '@/components/layout/AppShell';
import { LanguageProvider } from '@/lib/language';
import type { Lang } from '@/lib/types';
import { setInertiaPath } from './inertia';

/** Bọc component trong ngôn ngữ đang học, giống lúc chạy thật. */
export function renderWithLang(ui: ReactElement, lang: Lang = 'zh') {
  setInertiaPath(`/${lang}/today`);
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

/**
 * Dựng một trang trong khung chung ở đường dẫn cho trước.
 * Thay cho router cũ: giờ Laravel chọn trang, React chỉ nhận props.
 */
export function renderAt(path: string, ui: ReactElement, props: Record<string, unknown> = {}) {
  setInertiaPath(path, props);
  return render(<AppShell>{ui}</AppShell>);
}
