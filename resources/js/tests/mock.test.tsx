import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MockExams from '~/Modules/Exam/resources/js/pages/MockExams';
import MockRunner from '~/Modules/Exam/resources/js/pages/MockRunner';
import MockReport from '~/Modules/Exam/resources/js/pages/MockReport';
import type { MockAttempt, MockContent, MockExam } from '@/lib/types';
import { inertia } from './inertia';
import { renderAt } from './render';

const exam: MockExam = {
  id: 7, levelCode: 'HSK3', title: 'Đề mẫu HSK 3', source: null, isSample: true,
  durationMin: 25, questionCount: 4, mediaBase: '/de-thi/hsk3/',
};

const content: MockContent = {
  parts: [
    {
      key: 'L1', skill: 'listening', label: 'Nối hình', kind: 'choice', points: null, minChars: null,
      groups: [{ options: [{ emoji: '🚲' }, { emoji: '🎂' }], items: [{ no: 1, script: [{ who: '男', text: '生日快乐！' }] }] }],
    },
    {
      key: 'R1', skill: 'reading', label: 'Điền từ', kind: 'choice', points: null, minChars: null,
      groups: [{ passage: '我{1}茶。', items: [{ no: 2, prompt: '选择', options: [{ text: '喝' }, { text: '吃' }] }] }],
    },
    {
      key: 'W1', skill: 'writing', label: 'Viết chữ Hán', kind: 'hanzi', points: 40, minChars: null,
      groups: [{ items: [{ no: 3, prompt: '（tiān）气' }] }],
    },
    {
      key: 'W2', skill: 'writing', label: 'Bài ngắn', kind: 'essay', points: 60, minChars: 80,
      groups: [{ items: [{ no: 4, prompt: '写一篇短文' }] }],
    },
  ],
};

const runner = (secondsLeft = 1500) => renderAt('/zh/mock/attempts/9',
  <MockRunner attemptId={9} exam={exam} content={content} answers={{}} secondsLeft={secondsLeft} />);

afterEach(() => { vi.useRealTimers(); });

describe('Phòng thi thử', () => {
  it('trả lời đủ các dạng câu rồi nộp đúng theo số câu', () => {
    runner();
    fireEvent.click(screen.getByRole('button', { name: 'Câu 1: B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(screen.getByText('我（2）茶。')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /喝/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    fireEvent.change(screen.getByLabelText('Chữ Hán cho câu 3'), { target: { value: '天' } });
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    fireEvent.change(screen.getByLabelText('Bài viết cho câu 4'), { target: { value: '你好 。' } });
    expect(screen.getByText('3/80 chữ')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nộp ngay' }));
    expect(inertia.requests.at(-1)).toMatchObject({
      method: 'post', href: '/zh/mock/attempts/9', data: { answers: { 1: 1, 2: 0, 3: '天', 4: '你好 。' } },
    });
  });

  it('mỗi câu nghe chỉ được hai lượt, đổi trang không được thêm lượt', () => {
    vi.mocked(window.speechSynthesis.speak).mockImplementation((u) => { u.onend?.({} as SpeechSynthesisEvent); });
    runner();
    const play = () => screen.getByRole('button', { name: /Nghe|Đang phát/ });
    // Máy giả đọc xong ngay lập tức; chờ nút mở lại rồi nghe lượt hai.
    fireEvent.click(play());
    expect(screen.getByText('Còn 1 lượt nghe')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
    fireEvent.click(play());
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
    expect(screen.getByText('Còn 0 lượt nghe')).toBeInTheDocument();
    expect(play()).toBeDisabled();
  });

  it('tự lưu bài và tự nộp khi hết giờ', () => {
    vi.useFakeTimers();
    runner(5);
    fireEvent.click(screen.getByRole('button', { name: 'Câu 1: A' }));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(inertia.requests.at(-1)).toMatchObject({ method: 'patch', data: { answers: { 1: 0 } } });
    act(() => { vi.advanceTimersByTime(5000); });
    expect(inertia.requests.filter((r) => r.method === 'post')).toHaveLength(1);
  });
});

const attempt: MockAttempt = {
  id: 9, examId: 7, title: 'Đề mẫu HSK 3', levelCode: 'HSK3', isSample: true,
  scores: { listening: 100, reading: 0, writing: 40 }, total: 140, passed: null, finishedAt: '2026-12-23', waiting: [4],
};

describe('Kết quả thi thử', () => {
  it('tự chấm bài viết rồi gửi điểm; câu sai hiện đáp án', () => {
    const answered: MockContent = structuredClone(content);
    answered.parts[0].groups[0].items[0].answer = 1;
    answered.parts[1].groups[0].items[0].answer = 0;
    answered.parts[2].groups[0].items[0].answer = ['天'];
    answered.parts[3].groups[0].items[0].sample = '范文';
    renderAt('/zh/mock/attempts/9/report', (
      <MockReport
        attempt={attempt} exam={exam} content={answered}
        skills={{ listening: 'Nghe hiểu', reading: 'Đọc hiểu', writing: 'Viết' }} pass={{ total: 180, skill: 60 }}
        answers={{ 1: 1, 2: 1, 3: '天', 4: '你好。' }} selfScores={{}} correct={{ 1: true, 2: false, 3: true }}
      />
    ));

    expect(screen.getByText('B. 吃')).toBeInTheDocument();
    expect(screen.getByText('A. 喝')).toBeInTheDocument();
    expect(screen.getByText('范文')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Lưu điểm bài viết' });
    expect(save).toBeDisabled();
    fireEvent.click(within(screen.getByRole('group', { name: 'Tự chấm câu 4' })).getByRole('button', { name: 'Khá' }));
    fireEvent.click(save);
    expect(inertia.requests.at(-1)).toMatchObject({ method: 'patch', href: '/zh/mock/attempts/9/self-score', data: { scores: { 4: 75 } } });
  });
});

describe('Trang Thi thử', () => {
  const props = {
    structures: [{
      level: 'HSK3', durationMin: 80, questionCount: 70,
      skills: [{ key: 'listening' as const, label: 'Nghe hiểu', parts: [{ key: 'L1', label: 'Nối hình', count: 10 }] }],
    }],
    pass: { total: 180, skill: 60 }, exams: [exam], running: [7], attempts: [attempt],
  };

  it('đề đang dở thì cho làm tiếp', () => {
    renderAt('/zh/mock', <MockExams {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Làm tiếp' }));
    expect(inertia.requests.at(-1)).toMatchObject({ method: 'post', href: '/zh/mock/7/start' });
    expect(screen.getByText('Chờ chấm bài viết')).toBeInTheDocument();
  });

  it('ngôn ngữ chưa có cấu trúc đề thì báo trống', () => {
    renderAt('/en/mock', <MockExams {...props} structures={[]} exams={[]} running={[]} attempts={[]} />);
    expect(screen.getByText('Chưa có thi thử')).toBeInTheDocument();
  });
});
