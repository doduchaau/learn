import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithLang } from './render';
import { Dictation } from '@/components/learn/Dictation';
import { ReadingComprehension } from '@/components/learn/ReadingComprehension';

const dictation = {
  text: '我每天坐火车去工作。',
  reading: 'Wǒ měi tiān zuò huǒchē qù gōngzuò.',
  translationVi: 'Mỗi ngày tôi đi tàu hỏa đi làm.',
  hintVi: 'Nói về cách đi làm hàng ngày.',
};

describe('Nghe và chép', () => {
  it('đọc câu lên ngay khi vào bài và không để lộ chữ', () => {
    renderWithLang(<Dictation payload={dictation} onDone={vi.fn()} />);
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
    expect(screen.queryByText(dictation.text)).not.toBeInTheDocument();
    expect(screen.getByText(/Đại ý: Nói về cách đi làm/)).toBeInTheDocument();
  });

  it('chép đúng, thiếu dấu câu vẫn được tính đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<Dictation payload={dictation} onDone={vi.fn()} />);
    await user.type(screen.getByLabelText('Chép lại câu vừa nghe'), '我每天坐火车去工作');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
  });

  it('chép sai thì hiện đáp án và bản dịch', async () => {
    const user = userEvent.setup();
    renderWithLang(<Dictation payload={dictation} onDone={vi.fn()} />);
    await user.type(screen.getByLabelText('Chép lại câu vừa nghe'), '我每天坐汽车去工作');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Chưa đúng');
    expect(screen.getByText(dictation.translationVi)).toBeInTheDocument();
  });

  it('bấm Câu tiếp mới báo kết quả ra ngoài', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<Dictation payload={dictation} onDone={onDone} />);
    await user.type(screen.getByLabelText('Chép lại câu vừa nghe'), '我每天坐火车去工作');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(onDone).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('nghe chậm cũng gọi giọng đọc', async () => {
    const user = userEvent.setup();
    renderWithLang(<Dictation payload={dictation} onDone={vi.fn()} />);
    const before = (window.speechSynthesis.speak as unknown as { mock: { calls: unknown[] } }).mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Nghe chậm' }));
    expect((window.speechSynthesis.speak as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(before + 1);
  });
});

const reading = {
  title: 'Một ngày của Tiểu Lý',
  passage: '小李是公司的职员。',
  translationVi: 'Tiểu Lý là nhân viên công ty.',
  glossary: [{ term: '职员', meaningVi: 'nhân viên' }],
  questions: [
    { prompt: '小李做什么工作？', options: ['职员', '老师'], answerIndex: 0 },
    { prompt: '他几点起床？', options: ['七点', '八点'], answerIndex: 0 },
  ],
};

describe('Đọc hiểu', () => {
  it('giấu bản dịch cho tới khi bấm xem', async () => {
    const user = userEvent.setup();
    renderWithLang(<ReadingComprehension payload={reading} onDone={vi.fn()} />);
    expect(screen.queryByText(reading.translationVi)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem bản dịch tiếng Việt' }));
    expect(screen.getByText(reading.translationVi)).toBeInTheDocument();
  });

  it('mở bảng từ khó khi cần', async () => {
    const user = userEvent.setup();
    renderWithLang(<ReadingComprehension payload={reading} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Từ khó (1)' }));
    expect(screen.getByText('nhân viên')).toBeInTheDocument();
  });

  it('đi hết các câu hỏi rồi mới trả kết quả', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<ReadingComprehension payload={reading} onDone={onDone} />);

    expect(screen.getByText('Câu 1/2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /职员/ }));
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));

    expect(screen.getByText('Câu 2/2')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /七点/ }));
    await user.click(screen.getByRole('button', { name: 'Kết thúc' }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('sai một câu thì cả bài không tính là đúng', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<ReadingComprehension payload={reading} onDone={onDone} />);
    await user.click(screen.getByRole('button', { name: /老师/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Chưa đúng');
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    await user.click(screen.getByRole('button', { name: /七点/ }));
    await user.click(screen.getByRole('button', { name: 'Kết thúc' }));
    expect(onDone).toHaveBeenCalledWith(false);
  });
});
