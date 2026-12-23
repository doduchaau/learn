import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt } from './render';
import { practiceProps, reviewProps } from './props';
import { inertia } from './inertia';
import { pinyinMatches } from '@/lib/pinyin';
import Review from '~/Modules/Review/resources/js/pages/Review';
import Practice from '~/Modules/Practice/resources/js/pages/Practice';

describe('Ghi ngầm giữa phiên học', () => {
  it('chấm thẻ không tải lại danh sách thẻ, kẻo nhảy cóc', async () => {
    const user = userEvent.setup();
    renderAt('/zh/review', <Review {...reviewProps('zh')} />);
    await user.keyboard(' ');
    await user.keyboard('3');

    const only = inertia.requests.at(-1)?.options?.only ?? [];
    // Mảng rỗng nghĩa là "tải lại tất cả" đối với Inertia.
    expect(only.length).toBeGreaterThan(0);
    expect(only).not.toContain('dueCards');
  });

  it('báo sai nghĩa gửi lên server và khoá nút lại', async () => {
    const user = userEvent.setup();
    const props = reviewProps('zh');
    renderAt('/zh/review', <Review {...props} />);
    await user.keyboard(' ');
    await user.click(screen.getByRole('button', { name: 'Báo sai nghĩa' }));

    expect(inertia.requests.at(-1)).toMatchObject({
      method: 'post', href: `/zh/words/${props.dueCards[0].wordId}/report`,
    });
    expect(screen.getByRole('button', { name: /Đã báo/ })).toBeDisabled();
  });
});

describe('Gõ đáp án trên trang Bài tập', () => {
  it('tiếng Anh hỏi bằng nghĩa, xong từ này sang từ khác', async () => {
    const user = userEvent.setup();
    const props = practiceProps('en');
    const [first, second] = props.typingWords;
    renderAt('/en/practice', <Practice {...props} />);
    await user.click(screen.getByRole('tab', { name: /Gõ đáp án/ }));

    expect(screen.getByText(first.meaningVi)).toBeInTheDocument();
    expect(screen.queryByText(first.term)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Đáp án của bạn'), `${first.term}{Enter}`);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Đúng 1 · Sai 0')).toBeInTheDocument();
    expect(screen.getByText(second.meaningVi)).toBeInTheDocument();
  });

  it('gõ nv3er2 khớp với nǚ có dấu cách âm', () => {
    expect(pinyinMatches('nv3er2', "nǚ'ér")).toBe(true);
    expect(pinyinMatches('nv3er4', "nǚ'ér")).toBe(false);
  });
});
