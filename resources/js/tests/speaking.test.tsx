import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithLang } from './render';
import { Speaking } from '@/components/learn/Speaking';

const payload = {
  text: '你好，我叫小明。',
  reading: 'Nǐ hǎo, wǒ jiào Xiǎo Míng.',
  translationVi: 'Xin chào, tôi tên là Tiểu Minh.',
};

/** Máy nhận dạng giả: trả lại đúng câu được dặn trước. */
function mockRecognition(transcript: string | null, errorCode?: string) {
  class FakeRecognition {
    lang = '';
    continuous = false;
    interimResults = false;
    maxAlternatives = 1;
    onresult: ((e: unknown) => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;

    start() {
      window.setTimeout(() => {
        if (errorCode) this.onerror?.({ error: errorCode });
        else if (transcript !== null) this.onresult?.({ results: [[{ transcript, confidence: 0.9 }]] });
        this.onend?.();
      }, 0);
    }
    stop() { this.onend?.(); }
    abort() {}
  }
  (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition;
}

beforeEach(() => mockRecognition('你好，我叫小明。'));
afterEach(() => {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  vi.restoreAllMocks();
});

describe('Luyện nói', () => {
  it('hiện câu mẫu, phiên âm và nghĩa', () => {
    renderWithLang(<Speaking payload={payload} onDone={vi.fn()} />);
    expect(screen.getByText(payload.text)).toBeInTheDocument();
    expect(screen.getByText(payload.reading)).toBeInTheDocument();
    expect(screen.getByText(payload.translationVi)).toBeInTheDocument();
  });

  it('nói đúng thì báo đạt và cho biết máy nghe thành gì', async () => {
    const user = userEvent.setup();
    renderWithLang(<Speaking payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Bấm rồi nói/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi'));
    expect(screen.getByRole('status')).toHaveTextContent('đúng 100% số chữ');
  });

  it('nói thiếu chữ thì báo gần đúng', async () => {
    mockRecognition('你好');
    const user = userEvent.setup();
    renderWithLang(<Speaking payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Bấm rồi nói/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Chưa đúng'));
  });

  it('chưa cho dùng micro thì nói rõ phải bật quyền', async () => {
    mockRecognition(null, 'not-allowed');
    const user = userEvent.setup();
    renderWithLang(<Speaking payload={payload} onDone={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Bấm rồi nói/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/quyền micro/));
  });

  it('trình duyệt không nhận dạng được thì khoá nút và nói lý do', () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderWithLang(<Speaking payload={payload} onDone={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Bấm rồi nói/ })).toBeDisabled();
    expect(screen.getByText(/không nhận dạng được giọng nói/)).toBeInTheDocument();
  });

  it('bấm Câu tiếp mới báo ra ngoài', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<Speaking payload={payload} onDone={onDone} />);
    await user.click(screen.getByRole('button', { name: /Bấm rồi nói/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi'));
    expect(onDone).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(true);
  });
});
