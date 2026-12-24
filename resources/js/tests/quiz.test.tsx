import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Exam from '~/Modules/Exam/resources/js/pages/Exam';
import QuizRunner from '~/Modules/Exam/resources/js/pages/QuizRunner';
import QuizReport from '~/Modules/Exam/resources/js/pages/QuizReport';
import type { MockContent, QuizAttempt, ToeicLesson } from '@/lib/types';
import { inertia } from './inertia';
import { examProps } from './props';
import { renderAt } from './render';

const base = { points: null, minChars: null };
const origin = { examId: 4, title: 'Đề 4', mediaBase: '/en/mock/media/de-4/' };
const content: MockContent = {
  exam: 'toeic',
  parts: [
    { ...base, key: 'L3', skill: 'listening', label: 'Part 3 · Đoạn hội thoại', kind: 'choice', groups: [
      { origin, audio: 'a.mp3', items: [
        { no: 1, originNo: 32, prompt: 'Who is he?', answer: 0, options: [{ text: 'A cook' }, { text: 'A guard' }] },
        { no: 2, originNo: 33, prompt: 'Where is he?', answer: 0, options: [{ text: 'At home' }, { text: 'At work' }] },
      ] },
    ] },
    { ...base, key: 'R5', skill: 'reading', label: 'Part 5 · Hoàn thành câu', kind: 'choice', groups: [
      { origin, items: [{ no: 3, originNo: 101, prompt: 'He ------- here.', answer: 1, options: [{ text: 'work' }, { text: 'works' }] }] },
    ] },
  ],
};
const lesson: ToeicLesson = {
  topic: 'Hoà hợp chủ vị · ngôi thứ ba', translation: 'Anh ấy làm việc ở đây.', structure: 'He + V-s', why: 'Chủ ngữ số ít.',
  wrong: { 0: 'Thiếu -s.' }, vocab: [{ word: 'work (v)', meaning: 'làm việc' }],
};
const attempt: QuizAttempt = {
  id: 7, parts: ['Part 3 · Đoạn hội thoại', 'Part 5 · Hoàn thành câu'], correct: 2, total: 3, answered: 3, startedAt: '2026-12-24', finishedAt: '2026-12-24',
};

describe('Luyện câu TOEIC ngẫu nhiên', () => {
  it('chọn phần và số câu rồi bắt đầu', () => {
    const quiz = {
      parts: [{ key: 'L3', label: 'Part 3', skill: 'listening' as const, count: 9 }, { key: 'R5', label: 'Part 5', skill: 'reading' as const, count: 30 }],
      sizes: [10, 20], attempts: [attempt, { ...attempt, id: 8, correct: null, finishedAt: null, answered: 1 }],
    };
    renderAt('/en/exam', <Exam {...examProps('en')} quiz={quiz} />);
    fireEvent.click(screen.getByRole('button', { name: /Part 3/ }));
    fireEvent.click(screen.getByRole('button', { name: '20 câu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu luyện' }));
    expect(inertia.requests.at(-1)).toMatchObject({ href: '/en/exam/quiz', data: { parts: ['R5'], size: 20 } });
    expect(screen.getByRole('link', { name: 'Xem lời giải' })).toHaveAttribute('href', '/en/exam/quiz/7/report');
    expect(screen.getByRole('link', { name: 'Làm tiếp' })).toHaveAttribute('href', '/en/exam/quiz/8');
  });

  it('làm từng nhóm câu, còn câu trống thì hỏi lại trước khi nộp', () => {
    renderAt('/en/exam/quiz/7', <QuizRunner attemptId={7} content={content} answers={{}} />);
    expect(screen.getByRole('button', { name: 'Nghe' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /A cook/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    fireEvent.click(screen.getByRole('button', { name: /works/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
    expect(screen.getByText(/Còn 1 câu chưa trả lời/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Nộp ngay' }));
    expect(inertia.requests.at(-1)).toMatchObject({ href: '/en/exam/quiz/7', data: { answers: { 1: 0, 3: 1 } } });
  });

  it('kết quả chỉ ra câu sai, kiến thức cần ôn và lời giải', () => {
    renderAt('/en/exam/quiz/7/report',
      <QuizReport attempt={attempt} content={content} answers={{ 1: 0, 2: 0, 3: 0 }} correct={{ 1: true, 2: true, 3: false }} lessons={{ 3: lesson }} />);
    expect(screen.getByText('Hoà hợp chủ vị')).toBeInTheDocument();
    expect(screen.queryByText('Who is he?')).not.toBeInTheDocument();
    const note = within(screen.getByRole('region', { name: 'Lời giải câu 3' }));
    expect(note.getByText('Anh ấy làm việc ở đây.')).toBeInTheDocument();
    expect(note.getByText(/bạn chọn/)).toBeInTheDocument();
    expect(note.getByText(/Thiếu -s/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Chỉ câu sai' }));
    expect(screen.getByText('Who is he?')).toBeInTheDocument();
  });
});
