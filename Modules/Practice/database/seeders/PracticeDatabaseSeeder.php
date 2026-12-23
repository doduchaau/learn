<?php

namespace Modules\Practice\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Modules\Content\Database\Seeders\SeedData;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;
use Modules\Practice\Models\Mistake;

/** Sổ lỗi sai của tài khoản học thử. */
class PracticeDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::where('email', CoreDatabaseSeeder::DEMO_EMAIL)->first();
        if (! $user) {
            return;
        }

        foreach (SeedData::read()['mistakes'] as $row) {
            // Bài tập trong dữ liệu mẫu đánh số riêng, nên dò lại theo nội dung đề bài.
            $exerciseId = DB::table('exercises')
                ->where('language', $row['language'])
                ->where('payload', 'like', '%'.addslashes($row['correctAnswer']).'%')
                ->value('id');

            Mistake::updateOrCreate(
                ['user_id' => $user->id, 'language' => $row['language'], 'prompt' => $row['prompt']],
                [
                    'exercise_id' => $exerciseId,
                    'your_answer' => $row['yourAnswer'],
                    'correct_answer' => $row['correctAnswer'],
                    'correct_streak' => $row['correctStreak'],
                    'last_wrong_at' => $row['lastWrongAt'],
                ],
            );
        }
    }
}
