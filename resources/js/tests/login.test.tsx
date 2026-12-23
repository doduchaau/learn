import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { inertia, setInertiaPath } from './inertia';
import Login from '~/Modules/Core/resources/js/pages/Login';

describe('Màn hình đăng nhập', () => {
  it('là màn hình riêng, không dùng khung chung', () => {
    // app.tsx chỉ bọc AppShell khi layout là undefined.
    expect(Login.layout).toBeNull();
    setInertiaPath('/login');
    render(<Login />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('gửi email, mật khẩu và lựa chọn nhớ đăng nhập', async () => {
    const user = userEvent.setup();
    setInertiaPath('/login');
    render(<Login />);
    await user.type(screen.getByLabelText('Email'), 'a@example.test');
    await user.type(screen.getByLabelText('Mật khẩu'), 'matkhau{Enter}');

    expect(inertia.requests.at(-1)).toMatchObject({
      method: 'post', href: '/login', data: { email: 'a@example.test', password: 'matkhau', remember: true },
    });
  });
});
