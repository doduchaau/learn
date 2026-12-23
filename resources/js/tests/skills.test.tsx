import { beforeEach, describe, it, expect, vi } from 'vitest';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt, renderWithLang } from './render';
import { practiceProps, reviewProps, todayProps, examReportProps } from './props';
import { getWords } from './fixtures';
import { inertia } from './inertia';
import { ExerciseView } from '@/components/learn/ExerciseView';
import { TestQuestion } from '@/components/learn/TestQuestion';
import { Handwriting } from '@/components/learn/Handwriting';
import Practice from '~/Modules/Practice/resources/js/pages/Practice';
import Review from '~/Modules/Review/resources/js/pages/Review';
import Today from '~/Modules/Core/resources/js/pages/Today';
import ExamReport from '~/Modules/Exam/resources/js/pages/ExamReport';

/** Bản giả của HanziWriter: giữ lại `quiz` để test tự báo "viết xong, sai mấy nét". */
const quizzes: { char: string; finish: (wrong: number) => void }[] = [];
vi.mock('hanzi-writer', () => ({
  default: {
    create: (_node: unknown, char: string) => ({
      quiz: (options: { onComplete: (s: { totalMistakes: number }) => void }) => {
        quizzes.push({ char, finish: (wrong) => options.onComplete({ totalMistakes: wrong }) });
        return Promise.resolve();
      },
      cancelQuiz: vi.fn(),
    }),
  },
}));

const listening = {
  type: 'listening' as const, ask: 'listen' as const, prompt: '我喜欢喝茶。', promptReading: 'Wǒ xǐhuan hē chá.',
  options: ['Tôi thích uống trà.', 'Hôm nay trời mưa.', 'Anh ấy là bác sĩ.', 'Mấy giờ rồi?'], answerIndex: 0,
};

function setVoices(langs: string[]) {
  window.speechSynthesis.getVoices = () => langs.map((lang) => ({ lang })) as SpeechSynthesisVoice[];
}

beforeEach(() => {
  setVoices([]);
  quizzes.length = 0;
});

describe('Nghe hiểu', () => {
  it('đọc câu lên, giấu chữ tới khi trả lời', async () => {
    const user = userEvent.setup();
    renderWithLang(<ExerciseView payload={listening} onDone={vi.fn()} />);
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
    expect(screen.queryByText('我喜欢喝茶。')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tôi thích uống trà/ }));
    expect(screen.getByText('我喜欢喝茶。')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Đúng rồi');
  });

  it('máy không có giọng tiếng Trung thì hiện chữ, không bắt đoán mò', () => {
    setVoices(['vi-VN']);
    renderWithLang(<TestQuestion payload={listening} onPick={vi.fn()} />);
    expect(screen.getByText('我喜欢喝茶。')).toBeInTheDocument();
    expect(screen.getByText(/không có giọng đọc phù hợp/)).toBeInTheDocument();
  });
});

describe('Câu hỏi kiểm tra', () => {
  it('câu đọc hiện cả bài, câu ngữ pháp kèm bản dịch', () => {
    const { unmount } = renderWithLang(
      <TestQuestion payload={{ passage: '我家有四口人。', prompt: 'Nhà có mấy người?', options: ['Bốn', 'Năm'], answerIndex: 0 }} onPick={vi.fn()} />,
    );
    expect(screen.getByText('我家有四口人。')).toBeInTheDocument();
    unmount();

    renderWithLang(
      <TestQuestion payload={{ ask: 'blank', prompt: '她 ___ 老师。', hintVi: 'Cô ấy là giáo viên.', options: ['是', '很'], answerIndex: 0 }} onPick={vi.fn()} />,
    );
    expect(screen.getByText('Cô ấy là giáo viên.')).toBeInTheDocument();
  });

  it('báo cáo điểm dẫn tới đúng dạng bài của phần yếu nhất', () => {
    const { attempt } = examReportProps('zh');
    const bySection = [
      { key: 'vocabulary', label: 'Từ vựng', correct: 8, total: 8 },
      { key: 'listening', label: 'Nghe', correct: 1, total: 4 },
    ];
    renderAt('/zh/exam/report/1', <ExamReport attempt={{ ...attempt, bySection }} />);
    expect(screen.getByRole('link', { name: 'Ôn lại phần yếu' })).toHaveAttribute('href', '/zh/practice?dang=listening');
  });
});

describe('Viết chữ', () => {
  const word = { ...getWords('zh')[0], term: '学习', meaningVi: 'học tập', reading: 'xuéxí' };

  it('viết lần lượt từng chữ, sai ít nét vẫn đạt', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    renderWithLang(<Handwriting word={word} onDone={onDone} />);
    expect(screen.queryByText('学习')).not.toBeInTheDocument();

    act(() => quizzes.at(-1)!.finish(0));
    act(() => quizzes.at(-1)!.finish(2));
    expect(quizzes.map((q) => q.char)).toEqual(['学', '习']);
    expect(screen.getByText('学: sai 0 nét · 习: sai 2 nét')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('sai nhiều nét thì vào sổ lỗi sai theo id từ', async () => {
    const user = userEvent.setup();
    const props = practiceProps('zh');
    renderAt('/zh/practice', <Practice {...props} typingWords={[word]} initialFilter="writing" />);
    act(() => quizzes.at(-1)!.finish(5));
    act(() => quizzes.at(-1)!.finish(0));
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(inertia.requests.at(-1)).toMatchObject({
      href: `/zh/practice/words/${word.id}/wrong`, data: { kind: 'writing' },
    });
  });

  it('tiếng Anh không có mục viết chữ', () => {
    renderAt('/en/practice', <Practice {...practiceProps('en')} />);
    expect(screen.queryByText('Viết chữ')).not.toBeInTheDocument();
  });
});

describe('Gõ đáp án', () => {
  it('gõ sai thì gửi đúng phần đã gõ vào sổ lỗi sai', async () => {
    const user = userEvent.setup();
    const props = practiceProps('en');
    renderAt('/en/practice', <Practice {...props} initialFilter="typing" />);
    await user.type(screen.getByLabelText('Đáp án của bạn'), 'sai bét');
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(inertia.requests.at(-1)).toMatchObject({
      href: `/en/practice/words/${props.typingWords[0].id}/wrong`, data: { kind: 'typing', yourAnswer: 'sai bét' },
    });
  });
});

describe('Ôn chọn lọc', () => {
  it('trang Hôm nay có lối vào từ khó và từng chủ đề', () => {
    renderAt('/zh/today', <Today {...todayProps('zh')} />);
    expect(screen.getByRole('link', { name: 'Từ khó · 3 thẻ' })).toHaveAttribute('href', '/zh/review/focus');
    expect(screen.getByRole('link', { name: 'Du lịch · 5 thẻ' })).toHaveAttribute('href', `/zh/review/focus?topic=${encodeURIComponent('Du lịch')}`);
    expect(screen.getByRole('link', { name: 'IT · bài tập' })).toBeInTheDocument();
  });

  it('mục chưa có thẻ thì nói rõ, không báo là đã xong hôm nay', () => {
    renderAt('/zh/review/focus', <Review {...reviewProps('zh')} dueCards={[]} newCards={[]} exercises={[]} mistakes={[]} focus="Từ khó" />);
    expect(screen.getByText('Chưa có gì để ôn ở mục Từ khó')).toBeInTheDocument();
  });
});
