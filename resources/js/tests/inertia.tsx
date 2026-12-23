import { vi } from 'vitest';
import type { AnchorHTMLAttributes, ReactNode } from 'react';

/** Trạng thái giả của Inertia: trang hiện tại và props Laravel chia sẻ xuống. */
export interface InertiaState {
  url: string;
  props: Record<string, unknown>;
  visits: { href: string; options?: unknown }[];
  /** Mọi lần gửi dữ liệu lên server, để test soi đúng cái đã gửi. */
  requests: { method: string; href: string; data?: unknown; options?: { only?: string[] } }[];
}

export const inertia: InertiaState = { url: '/zh/today', props: { lang: 'zh' }, visits: [], requests: [] };

/** Đặt trang hiện tại. Dùng ở đầu mỗi test, nên xoá luôn lịch sử điều hướng. */
export function setInertiaPath(path: string, props: Record<string, unknown> = {}) {
  goTo(path, props);
  inertia.visits = [];
  inertia.requests = [];
}

function goTo(path: string, props: Record<string, unknown> = {}) {
  const lang = path.split('/').filter(Boolean)[0];
  inertia.url = path;
  inertia.props = { lang: lang === 'zh' || lang === 'en' ? lang : 'zh', ...props };
}

/** Bản giả của @inertiajs/react — đủ cho phần giao diện, không cần máy chủ. */
/** Các callback mà Inertia thật gọi sau một lần gửi dữ liệu. */
interface VisitCallbacks {
  only?: string[];
  onSuccess?: (page: unknown) => void;
  onFinish?: (visit: unknown) => void;
}

/**
 * Ghi lại một lần gửi dữ liệu rồi gọi callback y như Inertia thật khi server trả về OK.
 * Nhờ vậy test thấy được cả phần giao diện đổi sau khi lưu xong.
 */
function send(method: string) {
  return (href: string, data?: unknown, options?: VisitCallbacks) => {
    inertia.requests.push({ method, href, data, options });
    options?.onSuccess?.({ props: inertia.props });
    options?.onFinish?.({});
  };
}

export const inertiaMock = {
  usePage: () => ({ url: inertia.url, props: inertia.props, component: '', version: null }),
  router: {
    visit: (href: string, options?: unknown) => {
      inertia.visits.push({ href, options });
      // Đi tới trang mới thì cập nhật luôn trạng thái, giống lúc chạy thật.
      goTo(href);
    },
    get: send('get'),
    post: send('post'),
    patch: send('patch'),
    put: send('put'),
    delete: send('delete'),
    reload: vi.fn(),
  },
  Link: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
  Head: () => null,
  createInertiaApp: vi.fn(),
  useForm: vi.fn(),
};
