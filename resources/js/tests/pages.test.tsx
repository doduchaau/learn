import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt } from './render';
import { inertia } from './inertia';
import { examProps, examReportProps, examRunnerProps, grammarProps, mistakesProps, placementProps, reviewProps, settingsProps, statsProps, todayProps, vocabularyProps } from './props';
import Exam from '~/Modules/Exam/resources/js/pages/Exam';
import ExamReport from '~/Modules/Exam/resources/js/pages/ExamReport';
import ExamRunner from '~/Modules/Exam/resources/js/pages/ExamRunner';
import Grammar from '~/Modules/Content/resources/js/pages/Grammar';
import Mistakes from '~/Modules/Practice/resources/js/pages/Mistakes';
import Placement from '~/Modules/Core/resources/js/pages/Placement';
import Review from '~/Modules/Review/resources/js/pages/Review';
import SettingsPage from '~/Modules/Core/resources/js/pages/Settings';
import Sources from '~/Modules/Core/resources/js/pages/Sources';
import Stats from '~/Modules/Stats/resources/js/pages/Stats';
import Today from '~/Modules/Core/resources/js/pages/Today';
import Vocabulary from '~/Modules/Content/resources/js/pages/Vocabulary';

describe('Trang Hôm nay', () => {
  it('hiện bốn ô thống kê và lời nhắc ngôn ngữ còn lại', () => {
    renderAt('/zh/today', <Today {...todayProps('zh')} />);
    expect(screen.getAllByText('Thẻ đến hạn').length).toBeGreaterThan(0);
    expect(screen.getByText('Chuỗi ngày học')).toBeInTheDocument();
    expect(screen.getByText('Tỷ lệ nhớ')).toBeInTheDocument();
    expect(screen.getByText(/Bên kia còn — Tiếng Anh/)).toBeInTheDocument();
  });

  it('có nút vào phiên học', () => {
    renderAt('/zh/today', <Today {...todayProps('zh')} />);
    expect(screen.getByRole('link', { name: 'Vào phiên học' })).toHaveAttribute('href', '/zh/review');
  });
});

describe('Phiên học', () => {
  it('làm sai bài tập thì câu đó được báo vào sổ lỗi sai', async () => {
    const user = userEvent.setup();
    const props = reviewProps('zh');
    renderAt('/zh/review', <Review {...props} dueCards={[]} newCards={[]} />);

    const exercise = props.exercises[0];
    const payload = exercise.payload;
    if (payload.type !== 'multiple_choice') throw new Error('Bài đầu tiên phải là trắc nghiệm');
    const wrong = payload.options.find((_, i) => i !== payload.answerIndex)!;

    await user.click(screen.getByRole('button', { name: new RegExp(`${wrong}$`) }));
    // Chọn xong còn một bước xác nhận mới sang câu kế.
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));

    const sent = inertia.requests.find((r) => r.href.includes('/wrong'));
    expect(sent?.method).toBe('post');
    expect(sent?.href).toBe(`/zh/practice/${exercise.id}/wrong`);
  });

  it('bắt đầu ở chặng ôn thẻ đến hạn và hiện tiến độ phiên', () => {
    renderAt('/zh/review', <Review {...reviewProps('zh')} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Ôn thẻ đến hạn' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Tiến độ phiên học' })).toBeInTheDocument();
  });

  it('chấm điểm xong thì gửi lịch ôn mới lên Laravel', async () => {
    const user = userEvent.setup();
    renderAt('/zh/review', <Review {...reviewProps('zh')} />);

    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));
    await user.click(screen.getByRole('button', { name: /Tốt/ }));

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('post');
    expect(sent?.href).toMatch(/^\/zh\/review\/\d+$/);
    expect(sent?.data).toMatchObject({ rating: 'good', state: expect.any(String) });
    // Lịch kế tiếp phải là một mốc thời gian thật, do ts-fsrs tính.
    expect(Number.isNaN(Date.parse((sent?.data as { dueAt: string }).dueAt))).toBe(false);
  });

  it('chấm điểm xong thì tiến độ phiên tăng', async () => {
    const user = userEvent.setup();
    renderAt('/zh/review', <Review {...reviewProps('zh')} />);
    const before = screen.getByRole('progressbar', { name: 'Tiến độ phiên học' }).getAttribute('aria-valuenow');

    await user.click(screen.getByRole('button', { name: 'Xem đáp án' }));
    await user.click(screen.getByRole('button', { name: /Tốt/ }));

    const after = screen.getByRole('progressbar', { name: 'Tiến độ phiên học' }).getAttribute('aria-valuenow');
    expect(Number(after)).toBeGreaterThan(Number(before));
  });
});

describe('Trang Từ vựng', () => {
  it('lọc theo ô tìm kiếm', async () => {
    const user = userEvent.setup();
    renderAt('/zh/vocabulary', <Vocabulary {...vocabularyProps('zh')} />);
    await user.type(screen.getByLabelText('Tìm từ'), 'máy tính');
    expect(screen.getByText('电脑')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
  });

  it('lọc riêng các từ chưa duyệt nghĩa tiếng Việt', async () => {
    const user = userEvent.setup();
    renderAt('/zh/vocabulary', <Vocabulary {...vocabularyProps('zh')} />);
    await user.click(screen.getByRole('button', { name: /Chỉ từ chưa duyệt/ }));
    expect(screen.getByText('学习')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
  });

  it('gõ tìm kiếm thì hỏi server, vì kho từ không gửi hết xuống máy', async () => {
    const user = userEvent.setup();
    renderAt('/zh/vocabulary', <Vocabulary {...vocabularyProps('zh')} />);
    await user.type(screen.getByLabelText('Tìm từ'), 'máy tính');
    await waitFor(() => expect(inertia.requests).toHaveLength(1));
    expect(inertia.requests[0]).toMatchObject({ method: 'get', data: { q: 'máy tính' }, options: { only: ['words', 'total'] } });
  });

  it('tìm không ra thì báo trống', async () => {
    const user = userEvent.setup();
    renderAt('/zh/vocabulary', <Vocabulary {...vocabularyProps('zh')} />);
    await user.type(screen.getByLabelText('Tìm từ'), 'khongcotu');
    expect(screen.getByText('Chưa có gì ở đây')).toBeInTheDocument();
  });
});

describe('Trang Ngữ pháp', () => {
  it('mở và đóng được từng mục', async () => {
    const user = userEvent.setup();
    renderAt('/zh/grammar', <Grammar {...grammarProps('zh')} />);
    const first = screen.getByRole('button', { name: /是 — câu khẳng định/ });
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  it('giải thích bằng tiếng Việt, ví dụ có bản dịch', () => {
    renderAt('/zh/grammar', <Grammar {...grammarProps('zh')} />);
    expect(screen.getByText(/Dùng 是 để nối chủ ngữ/)).toBeInTheDocument();
    expect(screen.getByText('Tôi là học sinh.')).toBeInTheDocument();
  });
});

describe('Sổ lỗi sai', () => {
  it('báo đã trả lời đúng thì gửi lên Laravel', async () => {
    const user = userEvent.setup();
    renderAt('/zh/mistakes', <Mistakes {...mistakesProps('zh')} />);
    await user.click(screen.getAllByRole('button', { name: 'Đã trả lời đúng' })[0]);

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('patch');
    expect(sent?.href).toMatch(/^\/zh\/mistakes\/\d+$/);
    expect(sent?.data).toEqual({ correct: true });
  });

  it('đủ 3 lần đúng liên tiếp thì mục ra khỏi sổ', async () => {
    const user = userEvent.setup();
    renderAt('/zh/mistakes', <Mistakes {...mistakesProps('zh')} />);

    const item = screen.getByText('我 / 每天 / 学习 / 汉语').closest('li')!;
    expect(within(item).getByText('2/3')).toBeInTheDocument();

    await user.click(within(item).getByRole('button', { name: 'Đã trả lời đúng' }));
    expect(screen.queryByText('我 / 每天 / 学习 / 汉语')).not.toBeInTheDocument();
  });
});

describe('Đánh giá', () => {
  it('nộp bài thì gửi đáp án theo vị trí câu', async () => {
    const user = userEvent.setup();
    const props = examRunnerProps('zh');
    renderAt(`/zh/exam/${props.template.id}`, <ExamRunner {...props} />);

    // Trả lời câu đầu rồi nộp sớm.
    await user.click(screen.getAllByRole('button', { name: /^A/ })[0]);
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }));
    await user.click(screen.getAllByRole('button', { name: 'Nộp bài' }).at(-1)!);

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('post');
    expect(sent?.href).toBe(`/zh/exam/${props.template.id}`);
    expect((sent?.data as { answers: Record<string, number> }).answers).toEqual({ 0: 0 });
  });

  it('liệt kê đề thử kèm cấu trúc phần thi', () => {
    renderAt('/zh/exam', <Exam {...examProps('zh')} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Đề thử HSK 2' })).toBeInTheDocument();
    expect(screen.getByText('35 câu · 25′')).toBeInTheDocument();
  });

  it('đề thử có đồng hồ đếm ngược và không lộ đáp án', () => {
    renderAt('/zh/exam/1', <ExamRunner {...examRunnerProps('zh')} />);
    expect(screen.getByText(/Thời gian còn lại/)).toBeInTheDocument();
    expect(screen.getByText('Không xem đáp án giữa chừng.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('báo cáo điểm tách theo kỹ năng và chỉ ra phần yếu nhất', () => {
    renderAt('/zh/exam/report/1', <ExamReport {...examReportProps('zh')} />);
    expect(screen.getByText('Điểm theo kỹ năng')).toBeInTheDocument();
    expect(screen.getByText(/Yếu nhất:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ôn lại phần yếu' })).toBeInTheDocument();
  });
});

describe('Cài đặt', () => {
  it('bấm Lưu thì gửi cài đặt lên Laravel', async () => {
    const user = userEvent.setup();
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);

    await user.click(screen.getByRole('button', { name: 'Lưu' }));

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('patch');
    expect(sent?.href).toBe('/zh/settings');
    // Trình độ do bài kiểm tra đầu vào đặt, không gửi kèm ở đây.
    expect(sent?.data).not.toHaveProperty('levelIds');
    expect(sent?.data).toMatchObject({ newPerDay: { zh: 10, en: 10 }, theme: 'system' });
  });

  it('có mục cài riêng cho từng ngôn ngữ', () => {
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);
    expect(screen.getByLabelText('Số từ mới mỗi ngày — Tiếng Trung')).toHaveValue(10);
    expect(screen.getByLabelText('Số từ mới mỗi ngày — Tiếng Anh')).toHaveValue(10);
  });

  it('đổi giới hạn rồi lưu thì báo đã lưu', async () => {
    const user = userEvent.setup();
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);
    const input = screen.getByLabelText('Số từ mới mỗi ngày — Tiếng Trung');
    await user.clear(input);
    await user.type(input, '15');
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText('Đã lưu')).toBeInTheDocument();
  });

  it('bật tắt được đọc to', async () => {
    const user = userEvent.setup();
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);
    const toggle = screen.getByRole('switch', { name: 'Đọc to bằng giọng trình duyệt' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });
});

describe('Thống kê và Nguồn dữ liệu', () => {
  it('thống kê so cả hai ngôn ngữ trong một chỗ', () => {
    renderAt('/zh/stats', <Stats {...statsProps('zh')} />);
    expect(screen.getByText('So hai ngôn ngữ')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Biểu đồ số thẻ ôn/ })).toBeInTheDocument();
  });

  it('trang nguồn ghi rõ giấy phép', () => {
    renderAt('/zh/sources', <Sources />);
    // CC-CEDICT, CVDICT, Wiktionary và Octanove cùng giấy phép này.
    expect(screen.getAllByText('CC BY-SA 4.0')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'CC-CEDICT' })).toBeInTheDocument();
  });
});

describe('Kiểm tra đầu vào', () => {
  it('tự chọn cấp thì ghi thẳng vào hồ sơ', async () => {
    const user = userEvent.setup();
    renderAt('/zh/placement', <Placement {...placementProps('zh')} />);

    await user.click(screen.getByRole('button', { name: /HSK 1 · 300 từ/ }));

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('patch');
    expect(sent?.href).toBe('/zh/placement/level');
    expect(sent?.data).toEqual({ levelId: 1 });
  });

  it('trả lời hết các câu thì nộp bài lên server', async () => {
    const user = userEvent.setup();
    renderAt('/zh/placement', <Placement {...placementProps('zh')} />);
    await user.click(screen.getByRole('button', { name: 'Bắt đầu làm bài' }));

    // Hai mươi câu, bấm "Không biết" cho nhanh; câu cuối cùng là lúc bài tự nộp.
    for (let i = 0; i < 20; i++) {
      await user.click(screen.getByRole('button', { name: /Không biết/ }));
    }

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('post');
    expect(sent?.href).toBe('/zh/placement');
    expect(Object.keys((sent?.data as { answers: Record<string, number | null> }).answers).length).toBeGreaterThan(0);
  });

  it('hiện kết quả lượt gần nhất kèm cấp được xếp', () => {
    const levels = placementProps('zh').levels;
    renderAt('/zh/placement', (
      <Placement
        {...placementProps('zh')}
        chosenLevelId={levels[1].id}
        attempt={{
          id: 9,
          language: 'zh',
          levelId: levels[1].id,
          levelLabel: levels[1].label,
          correct: 14,
          total: 20,
          byLevel: [{ levelId: levels[0].id, code: levels[0].code, correct: 9, total: 10 }],
          skipped: false,
          finishedAt: '2026-12-20',
        }}
      />
    ));

    expect(screen.getByText(/đúng 14\/20 câu/)).toBeInTheDocument();
    expect(screen.getByText(`Đang ở ${levels[1].label}`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Làm lại bài đánh giá' })).toBeInTheDocument();
  });
});
