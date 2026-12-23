import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithLang } from './render';
import { MultipleChoice } from '@/components/learn/MultipleChoice';
import { FillBlank } from '@/components/learn/FillBlank';
import { SentenceOrder } from '@/components/learn/SentenceOrder';
import { Matching } from '@/components/learn/Matching';
import { TypingAnswer } from '@/components/learn/TypingAnswer';

describe('Trắc nghiệm', () => {
  const payload = {
    prompt: '学习', promptReading: 'xué xí',
    options: ['học tập', 'công việc', 'bắt đầu', 'cảm thấy'],
    answerIndex: 0, hintVi: 'Gồm chữ 学 và 习.',
  };

  it('chọn đúng thì báo đúng và hiện gợi ý', async () => {
    const user = userEvent.setup();
    renderWithLang(<MultipleChoice payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /học tập/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
    expect(screen.getByText('Gồm chữ 学 và 习.')).toBeInTheDocument();
  });

  it('hỏi ngược từ nghĩa ra từ thì không đọc đề tiếng Việt bằng giọng ngoại ngữ', () => {
    renderWithLang(<MultipleChoice payload={{ ask: 'term', prompt: 'học tập', options: ['学习', '工作', '开始', '觉得'], answerIndex: 0 }} onDone={vi.fn()} />);
    expect(screen.getByText('Chọn từ có nghĩa này')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('chọn sai thì chỉ ra đáp án đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<MultipleChoice payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /công việc/ }));
    const feedback = screen.getByRole('status');
    expect(feedback).toHaveTextContent('Chưa đúng');
    expect(feedback).toHaveTextContent('Đáp án: học tập');
  });

  it('khoá các lựa chọn sau khi đã trả lời', async () => {
    const user = userEvent.setup();
    renderWithLang(<MultipleChoice payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /học tập/ }));
    expect(screen.getByRole('button', { name: /công việc/ })).toBeDisabled();
  });

  it('báo kết quả đúng/sai cho phiên học khi bấm câu tiếp', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<MultipleChoice payload={payload} onDone={onDone} />);
    await user.click(screen.getByRole('button', { name: /bắt đầu/ }));
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(false);
  });
});

describe('Điền từ vào câu', () => {
  const payload = {
    sentence: '这个 ___ 很难。', reading: 'Zhège ___ hěn nán.',
    translationVi: 'Vấn đề này rất khó.', blankIndex: 1,
    options: ['问题', '工作', '电脑', '火车站'], answerIndex: 0,
  };

  it('luôn hiện bản dịch tiếng Việt của câu', () => {
    renderWithLang(<FillBlank payload={payload} onDone={vi.fn()} />);
    expect(screen.getByText('Vấn đề này rất khó.')).toBeInTheDocument();
  });

  it('điền đúng thì báo đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<FillBlank payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: '问题' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
  });

  it('điền sai thì hiện đáp án đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<FillBlank payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: '电脑' }));
    expect(screen.getByRole('status')).toHaveTextContent('Chưa đúng');
  });
});

describe('Sắp xếp câu', () => {
  const payload = {
    tokens: ['我', '每天', '学习', '汉语'],
    answer: ['我', '每天', '学习', '汉语'],
    translationVi: 'Mỗi ngày tôi học tiếng Trung.',
  };

  it('nút Kiểm tra chỉ mở khi đã dùng hết từ', async () => {
    const user = userEvent.setup();
    renderWithLang(<SentenceOrder payload={payload} onDone={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled();

    for (const token of payload.tokens) {
      await user.click(screen.getByRole('button', { name: token }));
    }
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeEnabled();
  });

  it('xếp đúng thứ tự thì báo đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<SentenceOrder payload={payload} onDone={vi.fn()} />);
    for (const token of payload.tokens) {
      await user.click(screen.getByRole('button', { name: token }));
    }
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
  });

  it('xếp sai thứ tự thì hiện câu đúng', async () => {
    const user = userEvent.setup();
    renderWithLang(<SentenceOrder payload={payload} onDone={vi.fn()} />);
    for (const token of ['我', '学习', '每天', '汉语']) {
      await user.click(screen.getByRole('button', { name: token }));
    }
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Chưa đúng');
    expect(screen.getByText('我 每天 学习 汉语')).toBeInTheDocument();
  });

  it('bấm lại một từ đã xếp thì trả nó về kho', async () => {
    const user = userEvent.setup();
    renderWithLang(<SentenceOrder payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: '我' }));
    await user.click(screen.getByRole('button', { name: '我' }));
    expect(screen.getByText('Bấm vào từ bên dưới để xếp câu')).toBeInTheDocument();
  });
});

describe('Ghép cặp', () => {
  const payload = {
    left: [
      { id: 'a', text: '你好', reading: 'nǐ hǎo' },
      { id: 'b', text: '谢谢', reading: 'xiè xie' },
    ],
    right: [
      { id: 'b', text: 'cảm ơn' },
      { id: 'a', text: 'xin chào' },
    ],
  };

  it('phải chọn ô bên trái trước mới ghép được', () => {
    renderWithLang(<Matching payload={payload} onDone={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'cảm ơn' })).toBeDisabled();
  });

  it('ghép hết thì báo xong và không sai lần nào', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<Matching payload={payload} onDone={onDone} />);

    await user.click(screen.getByRole('button', { name: /你好/ }));
    await user.click(screen.getByRole('button', { name: 'xin chào' }));
    await user.click(screen.getByRole('button', { name: /谢谢/ }));
    await user.click(screen.getByRole('button', { name: 'cảm ơn' }));

    expect(screen.getByText('Ghép đúng hết, không sai lần nào.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('đếm số lần ghép sai', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<Matching payload={payload} onDone={onDone} />);

    await user.click(screen.getByRole('button', { name: /你好/ }));
    await user.click(screen.getByRole('button', { name: 'cảm ơn' }));
    await user.click(screen.getByRole('button', { name: /你好/ }));
    await user.click(screen.getByRole('button', { name: 'xin chào' }));
    await user.click(screen.getByRole('button', { name: /谢谢/ }));
    await user.click(screen.getByRole('button', { name: 'cảm ơn' }));

    expect(screen.getByText('Xong, sai 1 lần.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(false);
  });
});

describe('Gõ đáp án', () => {
  it('tiếng Trung: gõ kiểu số vẫn tính đúng và hiện lại có dấu', async () => {
    const user = userEvent.setup();
    renderWithLang(<TypingAnswer prompt="学习" expected="xuéxí" onDone={vi.fn()} />, 'zh');
    await user.type(screen.getByLabelText('Đáp án của bạn'), 'xue2xi2');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
    expect(screen.getByLabelText('Đáp án của bạn')).toHaveValue('xuéxí');
  });

  it('tiếng Anh: không phân biệt hoa thường', async () => {
    const user = userEvent.setup();
    renderWithLang(<TypingAnswer prompt="hạn chót" expected="deadline" onDone={vi.fn()} />, 'en');
    await user.type(screen.getByLabelText('Đáp án của bạn'), 'Deadline');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
  });

  it('bỏ trống thì chưa cho kiểm tra', () => {
    renderWithLang(<TypingAnswer prompt="学习" expected="xuéxí" onDone={vi.fn()} />, 'zh');
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled();
  });
});
