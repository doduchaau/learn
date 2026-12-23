<?php

namespace Modules\Stats\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Services\Learner;
use Modules\Practice\Models\Mistake;
use Modules\Review\Models\Card;
use Modules\Review\Models\ReviewLog;
use Modules\Review\Services\CardDeck;
use Modules\Review\Services\LevelPath;

/**
 * Số liệu tiến độ của một ngôn ngữ.
 * Tất cả tính từ `cards` và `review_logs`, không giữ bảng thống kê riêng,
 * nên nhập lại nội dung cũng không làm lệch lịch sử.
 */
class Progress
{
    public static function forLanguage(string $language): array
    {
        $userId = Learner::id();
        $settings = Learner::settings();

        $dueCount = Card::forUser($userId, $language)->due()->count();
        $newAvailable = (new CardDeck($settings, $language))->newWordCount();

        $learnedWords = Card::forUser($userId, $language)->where('state', '!=', 'new')
            ->distinct('word_id')->count('word_id');

        $currentLevel = (new LevelPath($settings, $language))->current();
        $totalWords = $currentLevel?->vocab_total ?? Word::language($language)->count();

        return [
            'language' => $language,
            'currentLevelCode' => $currentLevel?->code ?? '—',
            'dueCount' => $dueCount,
            'newAvailable' => $newAvailable,
            'learnedWords' => $learnedWords,
            'totalWords' => $totalWords,
            'streakDays' => self::streak($userId),
            'retention' => self::retention($userId, $language),
            'minutesToday' => self::minutesToday($userId, $language),
            'mistakeCount' => Mistake::forUser($userId, $language)->stillOpen()->count(),
        ];
    }

    public static function bothLanguages(): array
    {
        return [
            'zh' => self::forLanguage('zh'),
            'en' => self::forLanguage('en'),
        ];
    }

    /** Số thẻ đến hạn của cả hai ngôn ngữ — chip đổi ngôn ngữ ở header cần. */
    public static function dueCounts(): array
    {
        $userId = Learner::id();

        return [
            'zh' => Card::forUser($userId, 'zh')->due()->count(),
            'en' => Card::forUser($userId, 'en')->due()->count(),
        ];
    }

    /** 14 ngày gần nhất, mỗi ngày một dòng kể cả ngày không học. */
    public static function dailyStats(string $language, int $days = 14): array
    {
        $userId = Learner::id();

        $rows = ReviewLog::where('user_id', $userId)
            ->where('language', $language)
            ->where('reviewed_at', '>=', now()->subDays($days - 1)->startOfDay())
            ->selectRaw('date(reviewed_at) as day')
            ->selectRaw('count(*) as reviews')
            ->selectRaw("sum(case when rating != 'again' then 1 else 0 end) as correct")
            ->selectRaw('sum(duration_ms) as ms')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $newPerDay = CardDeck::newWordsByDay($userId, $language, now()->subDays($days - 1)->startOfDay());

        return collect(range($days - 1, 0))
            ->map(function (int $daysAgo) use ($rows, $newPerDay) {
                $day = now()->subDays($daysAgo)->toDateString();
                $row = $rows->get($day);
                $reviews = (int) ($row->reviews ?? 0);

                return [
                    'date' => $day,
                    'newCount' => (int) ($newPerDay[$day] ?? 0),
                    'reviewCount' => $reviews,
                    'correctRate' => $reviews > 0 ? round(((int) $row->correct) / $reviews, 4) : 0,
                    'minutes' => (int) round(((int) ($row->ms ?? 0)) / 60000),
                ];
            })
            ->values()
            ->all();
    }

    /** Chuỗi ngày học liên tiếp, tính tới hôm nay hoặc hôm qua. */
    private static function streak(int $userId): int
    {
        $days = ReviewLog::where('user_id', $userId)
            ->selectRaw('date(reviewed_at) as day')
            ->distinct()
            ->orderByDesc('day')
            ->pluck('day')
            ->map(fn ($day) => Carbon::parse($day)->toDateString())
            ->all();

        if ($days === []) {
            return 0;
        }

        $cursor = now()->startOfDay();
        if ($days[0] !== $cursor->toDateString()) {
            $cursor = $cursor->subDay();
            if ($days[0] !== $cursor->toDateString()) {
                return 0;
            }
        }

        $streak = 0;
        foreach ($days as $day) {
            if ($day !== $cursor->toDateString()) {
                break;
            }
            $streak++;
            $cursor = $cursor->subDay();
        }

        return $streak;
    }

    /** Tỷ lệ nhớ 30 ngày gần nhất: số lần chấm khác "Quên" trên tổng số lần chấm. */
    private static function retention(int $userId, string $language): float
    {
        $row = ReviewLog::where('user_id', $userId)
            ->where('language', $language)
            ->where('reviewed_at', '>=', now()->subDays(30))
            ->selectRaw('count(*) as total')
            ->selectRaw("sum(case when rating != 'again' then 1 else 0 end) as kept")
            ->first();

        $total = (int) ($row->total ?? 0);

        return $total > 0 ? round(((int) $row->kept) / $total, 4) : 0;
    }

    private static function minutesToday(int $userId, string $language): int
    {
        $ms = (int) ReviewLog::where('user_id', $userId)
            ->where('language', $language)
            ->whereDate('reviewed_at', now()->toDateString())
            ->sum('duration_ms');

        return (int) round($ms / 60000);
    }

    /** Dùng chung cho mọi trang có danh sách cấp. */
    public static function levels(string $language): array
    {
        return Level::where('language', $language)->orderBy('order')->get()
            ->map(fn (Level $level) => $level->toPayload())->all();
    }
}
