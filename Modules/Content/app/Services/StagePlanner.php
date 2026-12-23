<?php

namespace Modules\Content\Services;

use Illuminate\Support\Facades\DB;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;

/**
 * Chia từ của mỗi cấp thành các chặng khoảng 50 từ.
 * Từ đã có chặng thì giữ nguyên; từ mới nhập xếp từ hay gặp vào chặng trước.
 */
class StagePlanner
{
    public const SIZE = 50;

    public static function assign(string $language): void
    {
        DB::transaction(function () use ($language) {
            foreach (Level::where('language', $language)->get() as $level) {
                self::assignLevel($level);
            }
        });
    }

    private static function assignLevel(Level $level): void
    {
        $waiting = Word::where('level_id', $level->id)->whereNull('stage')
            ->orderByRaw('coalesce(frequency_rank, 999999)')->learningOrder()->pluck('id');
        if ($waiting->isEmpty()) {
            return;
        }

        $stage = max(1, (int) Word::where('level_id', $level->id)->max('stage'));
        $room = max(0, self::SIZE - Word::where('level_id', $level->id)->where('stage', $stage)->count());

        while ($waiting->isNotEmpty()) {
            if ($room === 0) {
                // Phần đuôi quá ngắn thì dồn vào chặng trước, khỏi có chặng chỉ vài từ.
                $room = $waiting->count() < self::SIZE / 2 ? $waiting->count() : self::SIZE;
                $stage += $waiting->count() < self::SIZE / 2 ? 0 : 1;
            }
            Word::whereIn('id', $waiting->splice(0, $room))->update(['stage' => $stage]);
            $room = 0;
        }
    }
}
