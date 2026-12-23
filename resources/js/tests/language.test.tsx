import { describe, it, expect } from 'vitest';
import { swapLangInPath, otherLang, isLang, langName } from '@/lib/language';

describe('đường dẫn theo ngôn ngữ', () => {
  it('đổi đoạn ngôn ngữ nhưng giữ nguyên trang đang xem', () => {
    expect(swapLangInPath('/zh/review', 'en')).toBe('/en/review');
    expect(swapLangInPath('/en/exam/report/2', 'zh')).toBe('/zh/exam/report/2');
  });

  it('thêm đoạn ngôn ngữ khi đường dẫn chưa có', () => {
    expect(swapLangInPath('/review', 'zh')).toBe('/zh/review');
  });

  it('đường dẫn gốc về trang Hôm nay', () => {
    expect(swapLangInPath('/', 'en')).toBe('/en/today');
  });

  it('otherLang trả về ngôn ngữ còn lại', () => {
    expect(otherLang('zh')).toBe('en');
    expect(otherLang('en')).toBe('zh');
  });

  it('isLang chỉ chấp nhận zh và en', () => {
    expect(isLang('zh')).toBe(true);
    expect(isLang('en')).toBe(true);
    expect(isLang('vi')).toBe(false);
    expect(isLang(undefined)).toBe(false);
  });

  it('tên ngôn ngữ hiển thị bằng tiếng Việt', () => {
    expect(langName('zh')).toBe('Tiếng Trung');
    expect(langName('en')).toBe('Tiếng Anh');
  });
});
