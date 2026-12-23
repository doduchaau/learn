import { describe, it, expect } from 'vitest';
import { nextInterval, formatInterval, previewAll, applyRating } from '@/lib/fsrs';
import type { Card } from '@/lib/types';

const card: Card = {
  id: 1, userId: 1, language: 'zh', wordId: 1, direction: 'recognize',
  state: 'review', stability: 10, difficulty: 5, dueAt: new Date().toISOString(), reps: 3, lapses: 0,
};

describe('lịch ôn FSRS', () => {
  it('Quên thì ôn lại ngay trong phiên', () => {
    expect(nextInterval(card, 'again')).toBe(0);
  });

  it('khoảng ôn tăng dần theo mức Khó < Tốt < Dễ', () => {
    const hard = nextInterval(card, 'hard');
    const good = nextInterval(card, 'good');
    const easy = nextInterval(card, 'easy');
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });

  it('bốn nút chấm đều có nhãn khoảng ôn', () => {
    const preview = previewAll(card);
    expect(preview).toHaveLength(4);
    expect(preview.map((p) => p.rating)).toEqual(['again', 'hard', 'good', 'easy']);
    preview.forEach((p) => expect(p.label).toBeTruthy());
  });

  it('định dạng khoảng ôn bằng tiếng Việt', () => {
    expect(formatInterval(0)).toBe('<10 phút');
    expect(formatInterval(1)).toBe('1 ngày');
    expect(formatInterval(10)).toBe('10 ngày');
    expect(formatInterval(60)).toBe('2 tháng');
    expect(formatInterval(730)).toBe('2.0 năm');
  });

  it('chấm Quên làm giảm độ bền và tăng số lần quên', () => {
    const after = applyRating(card, 'again');
    expect(after.stability).toBeLessThan(card.stability);
    expect(after.lapses).toBe(1);
    expect(after.state).toBe('relearning');
  });

  it('chấm Tốt đẩy hạn ôn ra tương lai', () => {
    const after = applyRating(card, 'good');
    expect(new Date(after.dueAt).getTime()).toBeGreaterThan(Date.now());
    expect(after.reps).toBe(card.reps + 1);
  });

  it('độ khó luôn nằm trong khoảng 1–10', () => {
    let c = card;
    for (let i = 0; i < 30; i++) c = applyRating(c, 'again');
    expect(c.difficulty).toBeLessThanOrEqual(10);
    let e = card;
    for (let i = 0; i < 30; i++) e = applyRating(e, 'easy');
    expect(e.difficulty).toBeGreaterThanOrEqual(1);
  });
});
