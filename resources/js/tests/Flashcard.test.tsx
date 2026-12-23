import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithLang } from './render';
import { Flashcard } from '@/components/learn/Flashcard';
import type { Card, Word } from '@/lib/types';

const word: Word = {
  id: 3, language: 'zh', levelId: 1, term: '学习', reading: 'xué xí',
  meaningVi: 'học tập', meaningEn: 'to study', topic: 'Học hành', reviewedAt: null,
};

const card: Card = {
  id: 1, userId: 1, language: 'zh', wordId: 3, direction: 'recognize',
  state: 'review', stability: 8, difficulty: 5, dueAt: new Date().toISOString(), reps: 2, lapses: 0,
};

describe('Flashcard', () => {
  it('úp mặt sau cho tới khi bấm xem đáp án', async () => {
    const user = userEvent.setup();
    renderWithLang(<Flashcard word={word} card={card} onRate={vi.fn()} />);

    expect(screen.getByText('学习')).toBeInTheDocument();
    expect(screen.queryByText('học tập')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));
    expect(screen.getByText('học tập')).toBeInTheDocument();
    expect(screen.getByText('xué xí')).toBeInTheDocument();
  });

  it('chỉ hiện bốn nút chấm sau khi lật thẻ', async () => {
    const user = userEvent.setup();
    renderWithLang(<Flashcard word={word} card={card} onRate={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /Quên/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));

    ['Quên', 'Khó', 'Tốt', 'Dễ'].forEach((label) => {
      expect(screen.getByRole('button', { name: new RegExp(label) })).toBeInTheDocument();
    });
  });

  it('báo đúng mức chấm khi bấm', async () => {
    const user = userEvent.setup();
    const onRate = vi.fn();
    renderWithLang(<Flashcard word={word} card={card} onRate={onRate} />);

    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));
    await user.click(screen.getByRole('button', { name: /Tốt/ }));
    expect(onRate).toHaveBeenCalledWith('good');
  });

  it('gắn nhãn Chưa duyệt cho từ có nghĩa tiếng Việt dịch nháp', () => {
    renderWithLang(<Flashcard word={word} card={card} onRate={vi.fn()} />);
    expect(screen.getByText('Chưa duyệt')).toBeInTheDocument();
  });

  it('chiều "nhìn nghĩa đoán chữ" thì mặt trước là tiếng Việt', () => {
    renderWithLang(<Flashcard word={word} card={{ ...card, direction: 'recall' }} onRate={vi.fn()} />);
    expect(screen.getByText('học tập')).toBeInTheDocument();
    expect(screen.queryByText('学习')).not.toBeInTheDocument();
  });

  it('chiều "nghe đoán từ" thì mặt trước chỉ có nút nghe', () => {
    renderWithLang(<Flashcard word={word} card={{ ...card, direction: 'listen' }} onRate={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Nghe/ })).toBeInTheDocument();
    expect(screen.queryByText('学习')).not.toBeInTheDocument();
  });

  it('phím cách lật thẻ, phím 1–4 chấm điểm', async () => {
    const user = userEvent.setup();
    const onRate = vi.fn();
    renderWithLang(<Flashcard word={word} card={card} onRate={onRate} />);

    await user.keyboard(' ');
    expect(screen.getByText('học tập')).toBeInTheDocument();
    await user.keyboard('1');
    expect(onRate).toHaveBeenCalledWith('again');
  });

  it('gọi hàm báo sai nghĩa khi bấm nút báo lỗi', async () => {
    const user = userEvent.setup();
    const onReport = vi.fn();
    renderWithLang(<Flashcard word={word} card={card} onRate={vi.fn()} onReport={onReport} />);

    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));
    await user.click(screen.getByRole('button', { name: 'Báo sai nghĩa' }));
    expect(onReport).toHaveBeenCalledWith(word);
  });
});
