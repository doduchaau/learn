import { fsrs, generatorParameters, createEmptyCard, Rating as FsrsRating, State as FsrsState } from 'ts-fsrs';
import type { Card as FsrsCard, RecordLogItem } from 'ts-fsrs';
import type { Card, Rating } from './types';

/**
 * Lịch ôn theo FSRS.
 * Tính ở phía React bằng ts-fsrs rồi gửi trạng thái mới về Laravel lưu
 * (đúng như kế hoạch: React tính, Laravel giữ trạng thái thẻ và lịch sử ôn).
 */
const RATING_ORDER: Rating[] = ['again', 'hard', 'good', 'easy'];

/** Trần khoảng ôn: 10 năm. Không có trần thì chấm "Dễ" liên tục sẽ ra khoảng vô lý. */
export const MAX_INTERVAL_DAYS = 3650;

const scheduler = fsrs(generatorParameters({ maximum_interval: MAX_INTERVAL_DAYS, enable_fuzz: false }));

/** ts-fsrs không nhận Rating.Manual ở hàm next, nên chỉ khai bốn mức thật. */
type GradeRating = Parameters<ReturnType<typeof fsrs>['next']>[2];

const TO_FSRS_RATING: Record<Rating, GradeRating> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
};

const FROM_FSRS_STATE: Record<number, Card['state']> = {
  [FsrsState.New]: 'new',
  [FsrsState.Learning]: 'learning',
  [FsrsState.Review]: 'review',
  [FsrsState.Relearning]: 'relearning',
};

const TO_FSRS_STATE: Record<Card['state'], FsrsState> = {
  new: FsrsState.New,
  learning: FsrsState.Learning,
  review: FsrsState.Review,
  relearning: FsrsState.Relearning,
};

export interface SchedulePreview {
  rating: Rating;
  /** Khoảng cách tới lần ôn kế tiếp, tính bằng ngày. */
  intervalDays: number;
  label: string;
}

/** Đổi thẻ của mình sang hình dạng ts-fsrs. Thẻ mới thì mượn thẻ rỗng của thư viện. */
function toFsrsCard(card: Pick<Card, 'stability' | 'difficulty' | 'reps'> & Partial<Card>, now: Date): FsrsCard {
  const empty = createEmptyCard(now);
  if (!card.state || card.state === 'new' || card.stability <= 0) {
    return empty;
  }

  return {
    ...empty,
    due: card.dueAt ? new Date(card.dueAt) : now,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses ?? 0,
    state: TO_FSRS_STATE[card.state],
    last_review: now,
  };
}

function itemFor(card: Parameters<typeof toFsrsCard>[0], rating: Rating, now: Date): RecordLogItem {
  return scheduler.next(toFsrsCard(card, now), now, TO_FSRS_RATING[rating]);
}

export function nextInterval(
  card: Pick<Card, 'stability' | 'difficulty' | 'reps'> & Partial<Card>,
  rating: Rating,
  now: Date = new Date(),
): number {
  const { card: next } = itemFor(card, rating, now);
  const days = (next.due.getTime() - now.getTime()) / 86_400_000;
  // Dưới một ngày là đang trong bước học lại, hiện "<10 phút" cho dễ hiểu.
  return days < 0.9 ? 0 : Math.min(Math.round(days), MAX_INTERVAL_DAYS);
}

export function formatInterval(days: number): string {
  if (days <= 0) return '<10 phút';
  if (days === 1) return '1 ngày';
  if (days < 30) return `${days} ngày`;
  if (days < 365) return `${Math.round(days / 30)} tháng`;
  return `${(days / 365).toFixed(1)} năm`;
}

export function previewAll(card: Pick<Card, 'stability' | 'difficulty' | 'reps'> & Partial<Card>): SchedulePreview[] {
  const now = new Date();
  return RATING_ORDER.map((rating) => {
    const intervalDays = nextInterval(card, rating, now);
    return { rating, intervalDays, label: formatInterval(intervalDays) };
  });
}

export function applyRating(card: Card, rating: Rating, now: Date = new Date()): Card {
  const { card: next } = itemFor(card, rating, now);

  return {
    ...card,
    state: FROM_FSRS_STATE[next.state] ?? 'review',
    stability: Number(next.stability.toFixed(4)),
    difficulty: Number(next.difficulty.toFixed(4)),
    reps: next.reps,
    lapses: next.lapses,
    dueAt: next.due.toISOString(),
  };
}
