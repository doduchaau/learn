import { describe, it, expect } from 'vitest';
import { numberToToneMarks, stripTones, pinyinMatches } from '@/lib/pinyin';

describe('pinyin', () => {
  it('đổi số thanh điệu thành dấu', () => {
    expect(numberToToneMarks('ni3hao3')).toBe('nǐhǎo');
    expect(numberToToneMarks('xue2xi2')).toBe('xué xí'.replace(' ', ''));
    expect(numberToToneMarks('ma1')).toBe('mā');
  });

  it('thanh nhẹ (số 5) thì bỏ số, không thêm dấu', () => {
    expect(numberToToneMarks('xie4xie5')).toBe('xièxie');
  });

  it('đặt dấu đúng nguyên âm theo quy tắc a/e/ou', () => {
    expect(numberToToneMarks('hao3')).toBe('hǎo');
    expect(numberToToneMarks('gou3')).toBe('gǒu');
    expect(numberToToneMarks('hui4')).toBe('huì');
  });

  it('bỏ dấu để so gần đúng', () => {
    expect(stripTones('nǐhǎo')).toBe('nihao');
  });

  it('chấm đáp án: gõ số hay gõ dấu đều được', () => {
    expect(pinyinMatches('ni3hao3', 'nǐhǎo')).toBe(true);
    expect(pinyinMatches('nǐ hǎo', 'nǐhǎo')).toBe(true);
  });

  it('sai thanh điệu thì không đúng, trừ khi cho phép bỏ qua thanh', () => {
    expect(pinyinMatches('nihao', 'nǐhǎo')).toBe(false);
    expect(pinyinMatches('nihao', 'nǐhǎo', false)).toBe(true);
  });
});
