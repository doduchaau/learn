import { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';

/** Chờ người dùng ngừng gõ rồi mới hỏi server. */
const DELAY = 250;

/**
 * Bộ lọc đổi thì xin server lại đúng các prop trong `only`, giữ nguyên trang đang mở.
 * Kho có hơn chục nghìn từ nên không tải hết về máy để lọc được.
 */
export function useServerFilter(filter: Record<string, string | number | undefined>, only: string[]) {
  const query = JSON.stringify(filter);
  const sent = useRef(query);

  useEffect(() => {
    if (sent.current === query) return;
    const timer = window.setTimeout(() => {
      sent.current = query;
      const data = Object.fromEntries(Object.entries(JSON.parse(query)).filter(([, value]) => value !== ''));
      router.get(window.location.pathname, data as Record<string, string | number>, {
        only,
        preserveState: true,
        preserveScroll: true,
        // Ô lọc không đọc lại từ địa chỉ, nên để địa chỉ nguyên cho lần tải lại trang khỏi lệch.
        preserveUrl: true,
      });
    }, DELAY);
    return () => window.clearTimeout(timer);
    // `only` là hằng ở nơi gọi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
}
