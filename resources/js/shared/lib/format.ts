export function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function relativeDay(iso: string): string {
  const diff = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (diff < 0) return `quá hạn ${Math.abs(diff)} ngày`;
  if (diff === 0) return 'hôm nay';
  if (diff === 1) return 'ngày mai';
  return `còn ${diff} ngày`;
}

export function clockFromSeconds(total: number): string {
  const m = Math.floor(Math.max(total, 0) / 60);
  const s = Math.max(total, 0) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Trộn mảng, có thể truyền seed để test đoán được kết quả. */
export function shuffle<T>(items: T[], rnd: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Ngày hôm nay theo giờ của máy, dạng 2026-12-23. */
export function today(): string {
  return new Date().toLocaleDateString('sv-SE');
}
