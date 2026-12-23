<?php

namespace Modules\Review\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Modules\Content\Models\Word;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;
use Modules\Review\Models\Card;
use Modules\Review\Models\ReviewLog;

/**
 * Thẻ ôn và 14 ngày lịch sử chấm cho tài khoản học thử,
 * đủ để trang Thống kê và phiên học có số liệu thật thay vì số bịa ở frontend.
 */
class ReviewDatabaseSeeder extends Seeder
{
    private const DIRECTIONS = ['recognize', 'recall', 'listen'];

    public function run(): void
    {
        $user = User::where('email', CoreDatabaseSeeder::DEMO_EMAIL)->first();
        if (! $user) {
            return;
        }

        $words = Word::orderBy('id')->get();

        foreach ($words as $i => $word) {
            $direction = self::DIRECTIONS[$i % 3];
            $isNew = $i % 4 === 0;

            $card = Card::updateOrCreate(
                ['user_id' => $user->id, 'word_id' => $word->id, 'direction' => $direction],
                [
                    'language' => $word->language,
                    'state' => $isNew ? 'new' : 'review',
                    'stability' => $isNew ? 0 : 1 + ($i % 5) * 1.8,
                    'difficulty' => $isNew ? 0 : 4 + ($i % 4),
                    // Thẻ cũ thì hạn đã qua, nên vào phiên là thấy ngay.
                    'due_at' => $isNew ? now()->addDay() : now()->subDays($i % 3),
                    'reps' => $isNew ? 0 : $i,
                    'lapses' => $isNew ? 0 : $i % 2,
                ],
            );

            if ($isNew) {
                continue;
            }

            // Lịch sử chấm rải đều 14 ngày gần nhất.
            ReviewLog::where('card_id', $card->id)->delete();
            foreach (range(0, 13) as $daysAgo) {
                if (($daysAgo + $i) % 3 !== 0) {
                    continue;
                }

                ReviewLog::create([
                    'card_id' => $card->id,
                    'user_id' => $user->id,
                    'language' => $word->language,
                    'rating' => ['again', 'hard', 'good', 'good', 'easy'][($daysAgo + $i) % 5],
                    'duration_ms' => 2500 + (($daysAgo * 7 + $i) % 9) * 450,
                    'reviewed_at' => now()->subDays($daysAgo)->setTime(20, 0),
                ]);
            }
        }
    }
}
