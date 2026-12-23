import type { Lang } from './types';

const VOICE_LOCALE: Record<Lang, string> = { zh: 'zh-CN', en: 'en-US' };

/**
 * Đọc to bằng giọng sẵn của trình duyệt. Không có thì im lặng bỏ qua.
 * `rate` để bài chép chính tả đọc chậm lại khi người học bấm nghe lại.
 */
export function speak(text: string, lang: Lang, opts: { rate?: number } = {}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = VOICE_LOCALE[lang];
    utter.rate = opts.rate ?? (lang === 'zh' ? 0.85 : 0.95);
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/** Cao độ khác nhau để phân biệt người nói trong hội thoại, vì máy thường chỉ có một giọng. */
const PITCH: Record<string, number> = { 男: 0.75, 女: 1.2 };

/**
 * Đọc lần lượt các lời thoại. Tách theo câu vì trình duyệt hay cắt ngang câu đọc quá dài.
 * Trả về hàm dừng; `onEnd` chỉ được gọi khi đọc hết.
 */
export function speakLines(lines: { who?: string; text: string }[], lang: Lang, onEnd: () => void): () => void {
  if (!speechAvailable()) return () => {};
  const pieces = lines.flatMap((line) =>
    (line.text.match(/[^。！？]+[。！？]*[”’]?/g) ?? [line.text]).map((text) => ({ who: line.who, text })),
  );
  let stopped = false;
  window.speechSynthesis.cancel();
  pieces.forEach((piece, i) => {
    const utter = new SpeechSynthesisUtterance(piece.text);
    utter.lang = VOICE_LOCALE[lang];
    utter.rate = 0.9;
    utter.pitch = PITCH[piece.who ?? ''] ?? 1;
    if (i === pieces.length - 1) {
      utter.onend = utter.onerror = () => { if (!stopped) onEnd(); };
    }
    window.speechSynthesis.speak(utter);
  });
  return () => {
    stopped = true;
    window.speechSynthesis.cancel();
  };
}

/** Máy có danh sách giọng đọc nhưng không giọng nào hợp ngôn ngữ này. Chưa biết chắc thì coi như có. */
export function lacksVoice(lang: Lang): boolean {
  if (!speechAvailable()) return true;
  const voices = window.speechSynthesis.getVoices();
  return voices.length > 0 && !voices.some((voice) => voice.lang.toLowerCase().startsWith(lang));
}

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
