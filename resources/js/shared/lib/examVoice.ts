import type { ScriptLine } from './types';
import { speechAvailable } from './speech';

/** Giọng trong lời thoại của ETS: giới tính, rồi vùng (Mỹ, Anh, Úc, Canada). `N` là người dẫn. */
const ACCENT: Record<string, string[]> = {
  Am: ['en-US'],
  Br: ['en-GB', 'en-US'],
  Au: ['en-AU', 'en-NZ', 'en-GB', 'en-US'],
  Cn: ['en-CA', 'en-US'],
};
const FEMALE = /female|zira|hazel|susan|catherine|heera|linda|aria|jenny|michelle|ana|emma|ava|sonia|libby|maisie|natasha|clara|samantha|karen|moira|google us english/i;
const MALE = /\bmale|david|mark|george|james|ravi|richard|guy|eric|christopher|roger|steffan|andrew|brian|ryan|thomas|william|liam|daniel|alex|fred/i;

const isFemale = (name: string) => FEMALE.test(name);

/** Chọn giọng gần nhất với yêu cầu trong những giọng máy có. */
export function pickVoice(who: string | undefined, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const [sex, region] = (who ?? 'N').split('-');
  const wantFemale = sex === 'W';
  const matchesSex = (v: SpeechSynthesisVoice) => (wantFemale ? isFemale(v.name) : MALE.test(v.name) && !isFemale(v.name));
  for (const locale of ACCENT[region ?? 'Am'] ?? ['en-US']) {
    const found = english.find((v) => v.lang.replace('_', '-') === locale && matchesSex(v));
    if (found) return found;
  }
  return english.find(matchesSex) ?? english[0] ?? null;
}

/**
 * Đọc lời thoại lần lượt, nghỉ đúng số giây ghi trong đề. Tách theo câu vì trình duyệt hay cắt ngang câu quá dài.
 * Có đồng hồ canh: giọng đọc bị treo thì vẫn đi tiếp, không để phòng thi đứng im.
 */
export function playScript(lines: ScriptLine[], onEnd: () => void): () => void {
  const pieces = lines.flatMap((line) => {
    const texts = line.text.match(/[^.?!]+[.?!]*["”]?\s*/g) ?? [line.text];
    return texts.map((text, i) => ({ who: line.who, text: text.trim(), pause: i === texts.length - 1 ? (line.pause ?? 0) : 0 }));
  }).filter((piece) => piece.text !== '');
  let stopped = false;
  let timer: number | undefined;
  const voices = speechAvailable() ? window.speechSynthesis.getVoices() : [];

  function next(index: number) {
    if (stopped) return;
    if (index >= pieces.length) {
      onEnd();
      return;
    }
    const { who, text, pause } = pieces[index];
    let moved = false;
    const done = () => {
      if (moved || stopped) return;
      moved = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => next(index + 1), pause * 1000);
    };
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(who, voices);
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang ?? 'en-US';
    utter.rate = 0.95;
    // Máy chỉ có một giọng thì vẫn phân biệt được nam nữ nhờ cao độ.
    const needFemale = who?.startsWith('W') ?? false;
    if (!voice || needFemale !== isFemale(voice.name)) utter.pitch = needFemale ? 1.25 : 0.85;
    utter.onend = utter.onerror = done;
    timer = window.setTimeout(done, 4000 + text.length * 150);
    window.speechSynthesis.speak(utter);
  }

  if (!speechAvailable()) return () => {};
  window.speechSynthesis.cancel();
  next(0);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.speechSynthesis.cancel();
  };
}
