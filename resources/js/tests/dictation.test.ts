import { describe, it, expect } from 'vitest';
import { normalize, dictationMatches, tokenize, diffDictation } from '@/lib/dictation';

describe('Chuẩn hoá bài chép', () => {
  it('bỏ dấu câu và khoảng trắng thừa của tiếng Trung', () => {
    expect(normalize('我每天 坐火车，去工作。', 'zh')).toBe('我每天坐火车去工作');
  });

  it('hạ chữ thường và gộp khoảng trắng của tiếng Anh', () => {
    expect(normalize('  Please   SEND me the report. ', 'en')).toBe('please send me the report');
  });
});

describe('So khớp bài chép', () => {
  it('chép thiếu dấu câu vẫn tính đúng', () => {
    expect(dictationMatches('我每天坐火车去工作', '我每天坐火车去工作。', 'zh')).toBe(true);
  });

  it('chép sai một chữ thì tính sai', () => {
    expect(dictationMatches('我每天坐汽车去工作。', '我每天坐火车去工作。', 'zh')).toBe(false);
  });

  it('tiếng Anh không phân biệt hoa thường', () => {
    expect(dictationMatches('please send me the report', 'Please send me the report.', 'en')).toBe(true);
  });
});

describe('Tách đơn vị so sánh', () => {
  it('tiếng Trung tách từng chữ', () => {
    expect(tokenize('你好吗？', 'zh')).toEqual(['你', '好', '吗']);
  });

  it('tiếng Anh tách từng từ', () => {
    expect(tokenize('Send the report.', 'en')).toEqual(['send', 'the', 'report']);
  });
});

describe('Chỉ ra chỗ chép sai', () => {
  it('đánh dấu chữ sai, giữ nguyên chữ đúng', () => {
    const diff = diffDictation('我每天坐汽车', '我每天坐火车', 'zh');
    expect(diff.map((t) => t.state)).toEqual(['ok', 'ok', 'ok', 'ok', 'wrong', 'ok']);
  });

  it('chép thiếu thì báo thiếu', () => {
    const diff = diffDictation('我每天', '我每天坐火车', 'zh');
    expect(diff.filter((t) => t.state === 'missing').map((t) => t.text)).toEqual(['坐', '火', '车']);
  });

  it('chép thừa thì gạch bỏ phần thừa', () => {
    const diff = diffDictation('send the report now', 'send the report', 'en');
    expect(diff.at(-1)).toEqual({ text: 'now', state: 'extra' });
  });
});
