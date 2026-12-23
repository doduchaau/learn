import { afterEach, describe, it, expect, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt } from './render';
import { inertia } from './inertia';
import { learnProps, settingsProps, statsProps, todayProps } from './props';
import Today from '~/Modules/Core/resources/js/pages/Today';
import SettingsPage from '~/Modules/Core/resources/js/pages/Settings';
import Stats from '~/Modules/Stats/resources/js/pages/Stats';
import Learn from '~/Modules/Content/resources/js/pages/Learn';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  vi.unstubAllGlobals();
});

describe('Khung điều hướng và thông báo tập trung', () => {
  it('menu Thêm trên mobile mở ra toàn bộ trang phụ và đóng được bằng Esc', async () => {
    const user = userEvent.setup();
    renderAt('/zh/today', <Today {...todayProps('zh')} />, {
      auth: { name: 'Học viên', email: 'hocvien@example.test' },
    });

    await user.click(screen.getByRole('button', { name: 'Thêm' }));
    const dialog = screen.getByRole('dialog', { name: 'Danh mục đầy đủ' });

    expect(within(dialog).getByRole('link', { name: 'Từ vựng' })).toHaveAttribute('href', '/zh/vocabulary');
    expect(within(dialog).getByRole('link', { name: 'Nguồn dữ liệu' })).toHaveAttribute('href', '/zh/sources');
    expect(within(dialog).getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Danh mục đầy đủ' })).not.toBeInTheDocument();
  });

  it('tự động hiện Toast khi có status từ Inertia', () => {
    renderAt('/zh/today', <Today {...todayProps('zh')} />, { status: 'Đã lưu cài đặt.' });
    expect(screen.getByRole('status')).toHaveTextContent('Đã lưu cài đặt.');
  });
});

describe('Cài đặt giao diện và đổi mật khẩu', () => {
  it('chọn giao diện Tối cập nhật class dark và lưu vào localStorage', async () => {
    const user = userEvent.setup();
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);

    await user.click(screen.getByRole('button', { name: 'Tối' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('learn.theme')).toBe('dark');
  });

  it('gửi form đổi mật khẩu lên route PATCH password', async () => {
    const user = userEvent.setup();
    renderAt('/zh/settings', <SettingsPage {...settingsProps()} />);

    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'matkhaucu');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'matkhaumoi123');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'matkhaumoi123');
    await user.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('patch');
    expect(sent?.href).toBe('/zh/password');
    expect(sent?.data).toEqual({
      current: 'matkhaucu',
      password: 'matkhaumoi123',
      password_confirmation: 'matkhaumoi123',
    });
  });
});

describe('Thống kê an toàn khi chưa có dữ liệu', () => {
  it('không lỗi khi mảng dailyStats rỗng', () => {
    renderAt('/zh/stats', <Stats {...statsProps('zh')} stats={[]} />);
    expect(screen.getByRole('img', { name: /Biểu đồ số thẻ ôn/ })).toBeInTheDocument();
  });

  it('chuyển được chế độ biểu đồ giữa Số thẻ ôn và Phút học', async () => {
    const user = userEvent.setup();
    renderAt('/zh/stats', <Stats {...statsProps('zh')} />);
    await user.click(screen.getByRole('button', { name: 'Phút học' }));
    expect(screen.getAllByRole('button', { name: /phút$/ }).length).toBeGreaterThan(0);
  });
});

describe('Trang Từ mới hỗ trợ xem nét chữ ngay trong phiên học', () => {
  it('mở được khung thứ tự nét chữ Hán ở trang Từ mới', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ strokes: ['M 0 0 L 100 100'], medians: [[[0, 0], [100, 100]]] }),
    }));
    const user = userEvent.setup();
    renderAt('/zh/learn', <Learn {...learnProps('zh')} />);
    const btn = screen.getByRole('button', { name: 'Xem nét chữ' });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await user.click(btn);
    expect(screen.getByRole('button', { name: 'Ẩn nét chữ' })).toHaveAttribute('aria-expanded', 'true');
  });
});
