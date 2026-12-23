import { useEffect, useState } from 'react';
import { IconCheck, IconX } from './Icons';

/**
 * Thông báo ngắn gọn sau khi server trả `status` (lưu cài đặt, đổi mật khẩu, xếp cấp…).
 * Chỉ mount khi thật sự có thông điệp để không làm nhiễu các test tìm `role="status"`.
 */
export function Toast({ message }: { message?: string | null }) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(id);
  }, [message]);

  if (!message || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center lg:bottom-6 lg:justify-end">
      <div
        role="status"
        className="surface-card border-line shadow-float pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-sm font-medium text-ink"
      >
        <span className="tone-good grid h-6 w-6 place-items-center rounded-full border">
          <IconCheck className="h-3.5 w-3.5" />
        </span>
        <span>{message}</span>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Đóng thông báo"
          className="focus-ring ml-1 rounded-md p-1 text-soft hover:text-ink"
        >
          <IconX className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
