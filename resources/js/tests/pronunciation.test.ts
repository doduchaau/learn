import { describe, it, expect } from 'vitest';
import { scorePronunciation } from '@/lib/pronunciation';

describe('Chấm phát âm', () => {
  it('nói đúng cả câu thì đạt điểm tuyệt đối', () => {
    const s = scorePronunciation('你好，我叫小明。', '你好，我叫小明。', 'zh');
    expect(s.ratio).toBe(1);
    expect(s.verdict).toBe('good');
    expect(s.matched.every(Boolean)).toBe(true);
  });

  it('bỏ dấu câu vẫn tính là đúng', () => {
    expect(scorePronunciation('你好我叫小明', '你好，我叫小明。', 'zh').verdict).toBe('good');
  });

  it('thiếu vài chữ thì báo gần đúng và chỉ ra chữ chưa ra', () => {
    const s = scorePronunciation('你好我叫明', '你好，我叫小明。', 'zh');
    expect(s.verdict).toBe('close');
    expect(s.matched.filter((m) => !m)).toHaveLength(1);
  });

  it('nói sai hẳn thì bảo nói lại', () => {
    expect(scorePronunciation('谢谢', '你好，我叫小明。', 'zh').verdict).toBe('retry');
  });

  it('tiếng Anh so từng từ, không phân biệt hoa thường', () => {
    const s = scorePronunciation('Could you SEND me the report please', 'Could you send me the report, please?', 'en');
    expect(s.verdict).toBe('good');
  });

  it('nói thiếu từ trong câu tiếng Anh thì chỉ ra đúng từ còn thiếu', () => {
    const s = scorePronunciation('could you send me the please', 'could you send me the report please', 'en');
    expect(s.matched).toEqual([true, true, true, true, true, false, true]);
  });

  it('không nghe thấy gì thì không tính là đúng', () => {
    const s = scorePronunciation('', '你好', 'zh');
    expect(s.ratio).toBe(0);
    expect(s.verdict).toBe('retry');
  });
});
