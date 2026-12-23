import { useEffect, useState } from 'react';

/**
 * Đăng ký service worker. Chỉ chạy ở bản build thật —
 * lúc `npm run dev` mà bật thì sửa code xong vẫn thấy bản cũ.
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Không đăng ký được thì app vẫn chạy bình thường, chỉ là không dùng offline được.
    });
  });
}

/** Có mạng hay không — để hiện dải nhắc khi mất mạng. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  return online;
}
