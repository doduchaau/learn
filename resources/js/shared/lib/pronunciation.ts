import type { Lang } from './types';
import { normalize, tokenize } from './dictation';

export interface PronunciationScore {
  /** 0–1: phần đơn vị đọc đúng. */
  ratio: number;
  /** Tiếng Trung so từng chữ, tiếng Anh so từng từ. */
  matched: boolean[];
  heard: string;
  verdict: 'good' | 'close' | 'retry';
}

/**
 * Chấm phát âm bằng cách so chữ mà máy nghe được với câu mẫu.
 * Không đo cao độ hay thanh điệu — máy nhận dạng của trình duyệt không cho dữ liệu đó,
 * nên đây chỉ là "nói có ra đúng chữ không", đủ để tự luyện.
 */
export function scorePronunciation(heard: string, expected: string, lang: Lang): PronunciationScore {
  const want = tokenize(expected, lang);
  const got = tokenize(heard, lang);
  const pool = [...got];

  const matched = want.map((unit) => {
    const at = pool.indexOf(unit);
    if (at === -1) return false;
    pool.splice(at, 1);
    return true;
  });

  const hit = matched.filter(Boolean).length;
  const ratio = want.length === 0 ? 0 : hit / want.length;
  const exact = normalize(heard, lang) === normalize(expected, lang);

  return {
    ratio: exact ? 1 : ratio,
    matched: exact ? want.map(() => true) : matched,
    heard: heard.trim(),
    verdict: exact || ratio >= 0.9 ? 'good' : ratio >= 0.6 ? 'close' : 'retry',
  };
}
