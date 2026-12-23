import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt } from './render';
import { curateProps } from './props';
import { inertia, inertiaMock } from './inertia';
import Curate from '~/Modules/Content/resources/js/pages/Curate';

describe('Màn hình duyệt nghĩa tiếng Việt', () => {
  it('mặc định chỉ hiện từ chưa duyệt', () => {
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    const table = screen.getByRole('table');
    expect(within(table).getByText('学习')).toBeInTheDocument();
    expect(within(table).queryByText('你好')).not.toBeInTheDocument();
  });

  it('đếm số từ còn chờ duyệt', () => {
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    expect(screen.getByText('4 từ chờ duyệt')).toBeInTheDocument();
  });

  it('bấm D duyệt từ đang chọn, số chờ duyệt giảm', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    await user.keyboard('d');
    expect(screen.getByText('3 từ chờ duyệt')).toBeInTheDocument();
  });

  it('Enter mở ô sửa, Enter lần nữa lưu nghĩa mới và duyệt luôn', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);

    await user.keyboard('{Enter}');
    const input = screen.getByLabelText('Sửa nghĩa của 学习');
    await user.clear(input);
    await user.type(input, 'học, học tập{Enter}');

    // Duyệt xong thì từ rời khỏi danh sách đang lọc; bỏ lọc là thấy nghĩa mới.
    expect(screen.getByText('3 từ chờ duyệt')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Chỉ từ chưa duyệt' }));
    expect(screen.getByText('học, học tập')).toBeInTheDocument();
  });

  it('Esc bỏ sửa, giữ nguyên nghĩa cũ', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);

    await user.keyboard('{Enter}');
    const input = screen.getByLabelText('Sửa nghĩa của 学习');
    await user.clear(input);
    await user.type(input, 'nghĩa vứt đi{Escape}');

    expect(screen.queryByText('nghĩa vứt đi')).not.toBeInTheDocument();
    expect(screen.getByText('học tập')).toBeInTheDocument();
    expect(screen.getByText('4 từ chờ duyệt')).toBeInTheDocument();
  });

  it('duyệt xong thì gửi PATCH lên Laravel kèm nghĩa mới', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);

    await user.keyboard('{Enter}');
    const input = screen.getByLabelText('Sửa nghĩa của 学习');
    await user.clear(input);
    await user.type(input, 'học, học tập{Enter}');

    const sent = inertia.requests.at(-1);
    expect(sent?.method).toBe('patch');
    expect(sent?.href).toMatch(/^\/zh\/curate\/\d+$/);
    expect(sent?.data).toEqual({ meaningVi: 'học, học tập', reviewed: true });
  });

  it('bỏ duyệt cũng gửi lên server', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    await user.keyboard('d');
    await user.keyboard('u');
    expect(inertia.requests.at(-1)?.data).toMatchObject({ reviewed: false });
  });

  it('bỏ lọc thì thấy cả từ đã duyệt', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    await user.click(screen.getByRole('button', { name: 'Chỉ từ chưa duyệt' }));
    expect(within(screen.getByRole('table')).getByText('你好')).toBeInTheDocument();
  });

  it('duyệt cả loạt đang xem thì hết từ chờ', async () => {
    const user = userEvent.setup();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} />);
    await user.click(screen.getByRole('button', { name: /Duyệt cả 4 dòng đang xem/ }));
    expect(screen.getByText('0 từ chờ duyệt')).toBeInTheDocument();
    expect(screen.getByText('Không còn từ nào chờ duyệt')).toBeInTheDocument();
    // Cả loạt đi trong một yêu cầu, không phải mỗi từ một yêu cầu.
    expect(inertia.requests).toHaveLength(1);
    expect(inertia.requests[0]).toMatchObject({ method: 'post', href: '/zh/curate/approve' });
  });

  it('danh sách dài thì chỉ dựng 50 dòng, và chỉ duyệt đúng số dòng đang thấy', async () => {
    const user = userEvent.setup();
    const props = curateProps('zh');
    const base = props.words.find((w) => !w.reviewedAt)!;
    const words = Array.from({ length: 120 }, (_, i) => ({ ...base, id: 1000 + i, term: `từ ${i}` }));
    renderAt('/zh/curate', <Curate {...props} words={words} total={120} waiting={120} pending={120} />);

    expect(screen.getByText('Đang hiện 50 / 120 từ')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Duyệt cả 50 dòng đang xem/ }));

    expect((inertia.requests[0].data as { ids: number[] }).ids).toHaveLength(50);
    expect(screen.getByText('70 từ chờ duyệt')).toBeInTheDocument();
    // 50 dòng kế tiếp trồi lên thay chỗ.
    expect(screen.getByText('từ 50')).toBeInTheDocument();
  });

  it('hàng gần cạn mà server còn từ chờ thì tự xin loạt kế tiếp', async () => {
    const user = userEvent.setup();
    inertiaMock.router.reload.mockClear();
    renderAt('/zh/curate', <Curate {...curateProps('zh')} waiting={900} pending={900} />);
    expect(inertiaMock.router.reload).not.toHaveBeenCalled();

    await user.keyboard('d');
    expect(screen.getByText('899 từ chờ duyệt')).toBeInTheDocument();
    expect(inertiaMock.router.reload).toHaveBeenCalledTimes(1);
  });
});
