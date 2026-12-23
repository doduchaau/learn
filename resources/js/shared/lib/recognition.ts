import type { Lang } from './types';

const LOCALE: Record<Lang, string> = { zh: 'zh-CN', en: 'en-US' };

type RecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function recognitionAvailable(): boolean {
  return ctor() !== null;
}

export interface SpeechAttempt {
  transcript: string;
  confidence: number;
}

/**
 * Nghe một câu nói rồi trả lại chữ. Trình duyệt nào không có thì báo lỗi rõ ràng,
 * phần giao diện tự ẩn nút thu âm đi.
 */
export function listenOnce(lang: Lang): { promise: Promise<SpeechAttempt>; stop: () => void } {
  const Recognition = ctor();
  if (!Recognition) {
    return {
      promise: Promise.reject(new Error('Trình duyệt này không nhận dạng được giọng nói.')),
      stop: () => {},
    };
  }

  const recognition = new Recognition();
  recognition.lang = LOCALE[lang];
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  const promise = new Promise<SpeechAttempt>((resolve, reject) => {
    let got = false;

    recognition.onresult = (event) => {
      const best = event.results[0]?.[0];
      if (!best) return;
      got = true;
      resolve({ transcript: best.transcript, confidence: best.confidence ?? 0 });
    };
    recognition.onerror = (event) => {
      reject(new Error(errorText(event.error)));
    };
    recognition.onend = () => {
      if (!got) reject(new Error('Chưa nghe thấy gì. Thử nói to và gần micro hơn.'));
    };
  });

  recognition.start();
  return { promise, stop: () => recognition.stop() };
}

function errorText(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Trình duyệt chưa được phép dùng micro. Bật quyền micro rồi thử lại.';
    case 'no-speech':
      return 'Chưa nghe thấy gì. Thử nói to và gần micro hơn.';
    case 'audio-capture':
      return 'Không tìm thấy micro nào.';
    case 'network':
      return 'Nhận dạng giọng nói cần mạng. Phần này không dùng offline được.';
    default:
      return 'Không nhận dạng được lần này. Thử lại nhé.';
  }
}
