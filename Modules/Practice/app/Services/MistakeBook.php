<?php

namespace Modules\Practice\Services;

use App\Models\User;
use Modules\Content\Models\Exercise;
use Modules\Practice\Models\Mistake;

/**
 * Sổ lỗi sai.
 * Câu hỏi và đáp án đúng lấy thẳng từ payload của bài tập ở server, nên trình duyệt
 * không cần (và không thể) khai man nội dung; nó chỉ báo "câu này tôi làm sai".
 */
class MistakeBook
{
    /** Ghi một câu làm sai. Làm sai lại thì chuỗi đúng về 0, không tạo dòng mới. */
    public static function record(User $user, string $language, Exercise $exercise, ?string $yourAnswer = null): Mistake
    {
        $mistake = Mistake::firstOrNew([
            'user_id' => $user->id,
            'language' => $language,
            'exercise_id' => $exercise->id,
        ]);

        $mistake->fill([
            'prompt' => self::promptOf($exercise),
            'your_answer' => $yourAnswer ?: ($mistake->your_answer ?? '—'),
            'correct_answer' => self::answerOf($exercise),
            'correct_streak' => 0,
            'last_wrong_at' => now()->toDateString(),
        ])->save();

        return $mistake;
    }

    /** Câu hỏi hiện trong sổ, tuỳ dạng bài. */
    private static function promptOf(Exercise $exercise): string
    {
        $p = $exercise->payload;

        return match ($exercise->type) {
            'multiple_choice' => $p['prompt'] ?? '—',
            'fill_blank' => $p['sentence'] ?? '—',
            'sentence_order' => implode(' / ', $p['tokens'] ?? []),
            'matching' => implode(', ', array_column($p['left'] ?? [], 'text')),
            'dictation', 'speaking' => $p['text'] ?? '—',
            'reading' => $p['title'] ?? '—',
            default => '—',
        };
    }

    /** Đáp án đúng, để lúc chữa lại có cái mà đối chiếu. */
    private static function answerOf(Exercise $exercise): string
    {
        $p = $exercise->payload;

        return match ($exercise->type) {
            'multiple_choice', 'fill_blank' => $p['options'][$p['answerIndex'] ?? 0] ?? '—',
            'sentence_order' => implode($exercise->language === 'zh' ? '' : ' ', $p['answer'] ?? []),
            'matching' => implode(', ', array_column($p['right'] ?? [], 'text')),
            'dictation', 'speaking' => $p['text'] ?? '—',
            'reading' => $p['translationVi'] ?? '—',
            default => '—',
        };
    }
}
