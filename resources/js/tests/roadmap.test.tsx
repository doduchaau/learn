import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt } from './render';
import { pathSummary, roadmapProps, settingsProps, todayProps } from './props';
import { getExercises, getWords } from './fixtures';
import { inertia } from './inertia';
import Roadmap from '~/Modules/Core/resources/js/pages/Roadmap';
import SettingsPage from '~/Modules/Core/resources/js/pages/Settings';
import Today from '~/Modules/Core/resources/js/pages/Today';
import GapCheck from '~/Modules/Review/resources/js/pages/GapCheck';

const questions = getExercises('zh').filter((e) => e.payload.type === 'multiple_choice').slice(0, 2)
  .map((e, i) => ({ ...e, id: 900 + i }));
const [first] = questions;
const second = { ...first, id: 950 };

describe('Lối vào bài kiểm tra đầu vào', () => {
  it('trang Hôm nay mời làm bài khi chưa xếp cấp, xếp rồi thì thôi', () => {
    const { unmount } = renderAt('/zh/today', <Today {...todayProps('zh')} path={{ ...pathSummary, placed: false }} />);
    expect(screen.getByRole('link', { name: 'Kiểm tra đầu vào' })).toHaveAttribute('href', '/zh/placement');
    unmount();

    renderAt('/zh/today', <Today {...todayProps('zh')} />);
    expect(screen.queryByRole('link', { name: 'Kiểm tra đầu vào' })).not.toBeInTheDocument();
  });

  it('Cài đặt có nút riêng cho từng ngôn ngữ', () => {
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);
    expect(screen.getByRole('link', { name: 'Xếp lại' })).toHaveAttribute('href', '/zh/placement');
    expect(screen.getByRole('link', { name: 'Kiểm tra đầu vào' })).toHaveAttribute('href', '/en/placement');
  });
});

describe('Trang Lộ trình', () => {
  it('mở quanh chặng đang học, bấm mới hiện hết', async () => {
    const user = userEvent.setup();
    renderAt('/zh/roadmap', <Roadmap {...roadmapProps()} />);

    expect(screen.getByText(/Đang học · xong khoảng 05\/01/)).toBeInTheDocument();
    expect(screen.queryByText('Chặng 1')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem cả 7 chặng' }));
    expect(screen.getByText('Chặng 1')).toBeInTheDocument();
    expect(screen.getByText('Chặng 7')).toBeInTheDocument();
  });

  it('nói rõ hai điều kiện lên cấp và lối vào bài cuối cấp', () => {
    renderAt('/zh/roadmap', <Roadmap {...roadmapProps()} />);
    expect(screen.getByText(/120\/240 từ/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Làm bài cuối cấp' })).toHaveAttribute('href', '/zh/exam/5');
  });
});

describe('Dò từ cấp dưới', () => {
  it('trả lời hết thì gửi đáp án, "Không biết" gửi null', async () => {
    const user = userEvent.setup();
    renderAt('/zh/gap-check', <GapCheck questions={[first, second]} remaining={2} result={null} />);
    await user.click(screen.getByRole('button', { name: 'Bắt đầu dò' }));

    const options = first.payload.type === 'multiple_choice' ? first.payload.options : [];
    await user.click(screen.getByRole('button', { name: options[1] }));
    await user.click(screen.getByRole('button', { name: 'Không biết' }));

    expect(inertia.requests.at(-1)).toMatchObject({
      method: 'post', href: '/zh/gap-check', data: { answers: { [first.id]: 1, [second.id]: null } },
    });
  });

  it('chấm xong thì liệt kê từ còn hổng', () => {
    const word = getWords('zh')[0];
    renderAt('/zh/gap-check', <GapCheck questions={[]} remaining={0} result={{ total: 20, missed: [word] }} />);
    expect(screen.getByText('Biết 19/20 từ')).toBeInTheDocument();
    expect(screen.getByText(word.meaningVi)).toBeInTheDocument();
  });
});
