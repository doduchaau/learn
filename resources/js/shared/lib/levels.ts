import type { Level } from './types';

/**
 * Nhãn cấp theo id. Trước đây tra thẳng trong dữ liệu mẫu;
 * giờ mỗi trang nhận danh sách cấp qua props nên dựng bảng tra tại chỗ.
 */
export function levelLabeller(levels: Level[]): (levelId: number) => string {
  const map = new Map(levels.map((l) => [l.id, l.label]));
  return (levelId: number) => map.get(levelId) ?? '—';
}
