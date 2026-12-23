import { useOnline } from '@/lib/pwa';
import { IconWifiOff } from '@/components/ui/Icons';

/** Mất mạng thì nói thẳng là đang học ngoại tuyến, không để người dùng đoán. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;

  return (
    <div
      role="status"
      className="tone-warn flex items-center justify-center gap-2 border-b px-4 py-2 text-center text-xs font-medium sm:text-sm"
    >
      <IconWifiOff className="h-4 w-4 shrink-0" />
      <span>Đang ngoại tuyến. Bài đã tải vẫn học được, kết quả sẽ gửi lên khi có mạng lại.</span>
    </div>
  );
}
