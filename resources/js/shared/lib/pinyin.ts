/**
 * Chuẩn hoá pinyin gõ bằng số thanh điệu sang dấu: ni3hao3 -> nǐhǎo.
 * Dùng cho bài "Gõ đáp án" (đợt 2) và để so sánh đáp án khoan dung hơn.
 */
const VOWELS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  v: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

/** Nguyên âm nhận dấu theo quy tắc: a/e ưu tiên, "ou" thì o, còn lại là nguyên âm cuối. */
function toneTarget(syllable: string): number {
  const lower = syllable.toLowerCase();
  const a = lower.indexOf('a');
  if (a >= 0) return a;
  const e = lower.indexOf('e');
  if (e >= 0) return e;
  const ou = lower.indexOf('ou');
  if (ou >= 0) return ou;
  for (let i = lower.length - 1; i >= 0; i--) {
    if ('aeiouv'.includes(lower[i])) return i;
  }
  return -1;
}

export function numberToToneMarks(input: string): string {
  return input.replace(/([a-zA-ZüvÜ]+)([1-5])/g, (_m, letters: string, tone: string) => {
    const t = Number(tone);
    if (t === 5) return letters;
    const idx = toneTarget(letters);
    if (idx < 0) return letters;
    const ch = letters[idx].toLowerCase() === 'ü' ? 'v' : letters[idx].toLowerCase();
    const marked = VOWELS[ch]?.[t - 1];
    if (!marked) return letters;
    return letters.slice(0, idx) + marked + letters.slice(idx + 1);
  });
}

/** Bỏ dấu thanh để so sánh "gần đúng". */
export function stripTones(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u030f]/g, '').replace(/ü/g, 'v');
}

/** So đáp án pinyin: bỏ khoảng trắng và dấu cách âm (nǚ'ér), chấp nhận cả kiểu gõ số. */
export function pinyinMatches(input: string, expected: string, requireTones = true): boolean {
  const norm = (s: string) => numberToToneMarks(s).toLowerCase().replace(/[\s'’]+/g, '');
  const a = norm(input);
  const b = norm(expected);
  if (a === b) return true;
  return !requireTones && stripTones(a) === stripTones(b);
}
