import type { Lang } from './types';

/** Dấu câu của cả hai ngôn ngữ — chép thiếu dấu câu không tính là sai. */
const PUNCT = /[。，、？！；：“”‘’（）《》〈〉…·.,?!;:'"()[\]{}\-–—]/g;

/**
 * Chuẩn hoá câu trước khi so: bỏ dấu câu, gộp khoảng trắng, hạ chữ thường.
 * Tiếng Trung bỏ luôn khoảng trắng vì người học hay chép dính hoặc tách tuỳ ý.
 */
export function normalize(text: string, lang: Lang): string {
  const base = text.replace(PUNCT, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return lang === 'zh' ? base.replace(/\s+/g, '') : base;
}

export function dictationMatches(input: string, expected: string, lang: Lang): boolean {
  return normalize(input, lang) === normalize(expected, lang);
}

export type TokenState = 'ok' | 'wrong' | 'missing' | 'extra';

export interface DiffToken {
  text: string;
  state: TokenState;
}

/**
 * Tách thành đơn vị so sánh: chữ Hán so từng chữ, tiếng Anh so từng từ.
 * Đủ để chỉ ra chỗ chép sai mà không cần thuật toán diff đầy đủ.
 */
export function tokenize(text: string, lang: Lang): string[] {
  const clean = text.replace(PUNCT, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  return lang === 'zh'
    ? clean.replace(/\s+/g, '').split('')
    : clean.toLowerCase().split(' ');
}

/** So bài chép với đáp án, trả về từng đơn vị kèm trạng thái để tô màu. */
export function diffDictation(input: string, expected: string, lang: Lang): DiffToken[] {
  const got = tokenize(input, lang);
  const want = tokenize(expected, lang);
  const out: DiffToken[] = [];

  for (let i = 0; i < Math.max(got.length, want.length); i += 1) {
    const g = got[i];
    const w = want[i];
    if (g === undefined) out.push({ text: w, state: 'missing' });
    else if (w === undefined) out.push({ text: g, state: 'extra' });
    else out.push({ text: w, state: g === w ? 'ok' : 'wrong' });
  }
  return out;
}
