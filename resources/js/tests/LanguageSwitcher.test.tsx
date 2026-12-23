import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageProvider } from '@/lib/language';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { inertia, setInertiaPath } from './inertia';

function setup(initial = '/zh/review') {
  setInertiaPath(initial);
  return render(
    <LanguageProvider>
      <LanguageSwitcher badges={{ zh: 24, en: 17 }} />
    </LanguageProvider>,
  );
}

describe('chế độ chuyển ngôn ngữ', () => {
  it('đánh dấu ngôn ngữ đang học theo props Laravel chia sẻ xuống', () => {
    setup('/zh/review');
    expect(screen.getByRole('radio', { name: 'Tiếng Trung' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Chuyển sang Tiếng Anh' })).toHaveAttribute('aria-checked', 'false');
  });

  it('đổi ngôn ngữ nhưng vẫn ở đúng trang đang xem', async () => {
    const user = userEvent.setup();
    setup('/zh/review');
    await user.click(screen.getByRole('radio', { name: 'Chuyển sang Tiếng Anh' }));
    expect(inertia.visits.at(-1)?.href).toBe('/en/review');
  });

  it('nhớ lựa chọn vào localStorage để lần sau mở lại đúng ngôn ngữ', async () => {
    const user = userEvent.setup();
    setup('/zh/today');
    await user.click(screen.getByRole('radio', { name: 'Chuyển sang Tiếng Anh' }));
    expect(window.localStorage.getItem('learn.activeLanguage')).toBe('en');
  });

  it('đặt data-lang lên thẻ html để đổi màu nhấn theo ngôn ngữ', () => {
    setup('/zh/today');
    expect(document.documentElement.getAttribute('data-lang')).toBe('zh');
    setup('/en/today');
    expect(document.documentElement.getAttribute('data-lang')).toBe('en');
  });

  it('hiện số thẻ đến hạn của cả hai ngôn ngữ', () => {
    setup('/zh/today');
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('17')).toBeInTheDocument();
  });

  it('bấm lại ngôn ngữ đang chọn thì không đi đâu cả', async () => {
    const user = userEvent.setup();
    setup('/zh/review');
    await user.click(screen.getByRole('radio', { name: 'Tiếng Trung' }));
    expect(inertia.visits).toHaveLength(0);
  });
});
