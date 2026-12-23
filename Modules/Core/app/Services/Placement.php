<?php

namespace Modules\Core\Services;

use App\Models\User;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Core\Models\PlacementAttempt;
use Modules\Core\Models\UserSetting;
use Modules\Practice\Services\QuestionBank;

/**
 * Bài kiểm tra đầu vào.
 * B6 chốt không có kỳ thi, trình độ hiện tại suy ra từ bài này, nên chấm ở server
 * rồi ghi thẳng cấp vào hồ sơ: mỗi tài khoản một trình độ riêng.
 */
class Placement
{
    /** Số câu tối thiểu mỗi lượt. */
    public const QUESTION_COUNT = 20;

    /** Ít hơn thế này thì một cấp dễ qua nhờ đoán bừa. */
    private const MIN_PER_LEVEL = 5;

    /** Phải đúng bao nhiêu phần câu của một cấp mới coi là qua cấp đó. */
    private const PASS_RATIO = 0.6;

    /**
     * Mỗi năm câu của một cấp có ngần này câu cho từng kỹ năng, phần còn lại hỏi từ vựng.
     */
    private const PER_FIVE = ['listening' => 1, 'reading' => 1, 'grammar' => 1];

    /**
     * Bộ câu hỏi cho lượt sắp làm của người học hiện tại.
     * Server dựng cùng một danh sách khi chấm nên không cần tin số liệu gửi lên.
     */
    public static function questions(string $language, int $count = self::QUESTION_COUNT): Collection
    {
        $bank = Exercise::language($language)->meaningChoice();
        $levelIds = Level::where('language', $language)->whereIn('id', (clone $bank)->select('level_id'))
            ->orderBy('order')->pluck('id');

        if ($levelIds->isEmpty()) {
            return collect();
        }

        // Mỗi lượt một đề khác. Số lượt chỉ tăng sau khi chấm xong, nên lúc chấm ra đúng đề đã phát.
        $seed = PlacementAttempt::forUser(Learner::id(), $language)->count();
        $perLevel = max(self::MIN_PER_LEVEL, (int) ceil($count / $levelIds->count()));
        $count = max($count, self::MIN_PER_LEVEL * $levelIds->count());

        // Chia đều cho các cấp, đi từ dễ tới khó.
        $pool = $levelIds->flatMap(
            fn (int $id) => self::levelQuestions(new QuestionBank($language, $id, $seed), $perLevel),
        );

        // Ít câu hơn số cần thì lặp lại cho đủ, như giao diện vẫn làm.
        return collect(range(0, $count - 1))->map(fn (int $i) => $pool[$i % $pool->count()]);
    }

    /** Từ vựng trước, rồi nghe, đọc, ngữ pháp. Cấp thiếu câu của kỹ năng nào thì bù bằng từ vựng. */
    private static function levelQuestions(QuestionBank $bank, int $count): Collection
    {
        $skills = collect(self::PER_FIVE)->map(
            // Đáp án gửi về theo id bài, nên mỗi bài đọc chỉ hỏi một câu.
            fn (int $share, string $skill) => $bank->take($skill, intdiv($count * $share, 5))->unique('id'),
        )->flatten(1);

        return $bank->take('vocabulary', $count - $skills->count())->concat($skills);
    }

    /**
     * Chấm một lượt làm bài.
     *
     * @param  array<int, int>  $answers  id câu hỏi => thứ tự đáp án đã chọn
     */
    public static function grade(User $user, string $language, array $answers): PlacementAttempt
    {
        $questions = self::questions($language);
        $levels = Level::where('language', $language)->orderBy('order')->get()->keyBy('id');

        $byLevel = [];
        $correct = 0;

        foreach ($questions as $question) {
            $levelId = $question->level_id;
            $byLevel[$levelId] ??= [
                'levelId' => $levelId,
                'code' => $levels[$levelId]->code ?? '—',
                'correct' => 0,
                'total' => 0,
            ];
            $byLevel[$levelId]['total']++;

            $chosen = $answers[$question->id] ?? null;
            if ($chosen !== null && $chosen === ($question->payload['answerIndex'] ?? null)) {
                $byLevel[$levelId]['correct']++;
                $correct++;
            }
        }

        $attempt = PlacementAttempt::create([
            'user_id' => $user->id,
            'language' => $language,
            'level_id' => self::decideLevel($levels, $byLevel)?->id,
            'correct' => $correct,
            'total' => $questions->count(),
            'by_level' => array_values($byLevel),
            'skipped' => false,
            'finished_at' => now(),
        ]);

        if ($attempt->level_id) {
            self::setLevel($user, $language, $attempt->level_id);
        }

        return $attempt;
    }

    /** Ghi trình độ của một ngôn ngữ vào hồ sơ. */
    public static function setLevel(User $user, string $language, int $levelId): void
    {
        $settings = UserSetting::firstOrCreate(['user_id' => $user->id], UserSetting::defaults($user->id));

        $settings->update([
            'level_ids' => [...($settings->level_ids ?? []), $language => $levelId],
        ]);
    }

    /**
     * Cấp cao nhất qua được khi đi lần lượt từ dưới lên; hụt cấp nào thì dừng ở đó,
     * kẻo đoán trúng vài câu C1 mà nhảy cóc qua B1.
     * Chưa qua cấp nào thì bắt đầu từ cấp thấp nhất, không để trống.
     */
    private static function decideLevel(Collection $levels, array $byLevel): ?Level
    {
        $passed = $levels->filter(fn (Level $level) => isset($byLevel[$level->id]))
            ->takeWhile(fn (Level $level) => $byLevel[$level->id]['correct'] / $byLevel[$level->id]['total'] >= self::PASS_RATIO);

        return $passed->last() ?? $levels->first();
    }
}
