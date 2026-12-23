<?php

namespace Modules\Practice\Services;

use App\Models\User;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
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
        return self::write($user, $language, ['exercise_id' => $exercise->id],
            self::promptOf($exercise), self::answerOf($exercise), $yourAnswer);
    }

    /**
     * Ghi một từ gõ sai hoặc viết sai nét.
     *
     * @param  string  $kind  typing hoặc writing
     */
    public static function recordWord(User $user, string $language, Word $word, string $kind, ?string $yourAnswer = null): Mistake
    {
        [$prompt, $answer] = match (true) {
            $kind === 'writing' => ["Viết chữ: {$word->meaning_vi} ({$word->reading})", $word->term],
            $language === 'zh' => ["{$word->term} ({$word->meaning_vi})", $word->reading],
            default => [$word->meaning_vi, $word->term],
        };

        return self::write($user, $language, ['word_id' => $word->id, 'kind' => $kind], $prompt, $answer, $yourAnswer);
    }

    /** @param  array<string, int|string>  $source  bài hoặc từ bị sai, dùng để nhận ra dòng đã có */
    private static function write(User $user, string $language, array $source, string $prompt, string $answer, ?string $yourAnswer): Mistake
    {
        $mistake = Mistake::firstOrNew(['user_id' => $user->id, 'language' => $language, ...$source]);

        $mistake->fill([
            'prompt' => $prompt,
            'your_answer' => $yourAnswer ?: ($mistake->your_answer ?? '—'),
            'correct_answer' => $answer,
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
            'multiple_choice', 'listening' => $p['prompt'] ?? '—',
            'fill_blank', 'grammar' => $p['sentence'] ?? '—',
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
            'multiple_choice', 'listening', 'fill_blank', 'grammar' => $p['options'][$p['answerIndex'] ?? 0] ?? '—',
            'sentence_order' => implode($exercise->language === 'zh' ? '' : ' ', $p['answer'] ?? []),
            'matching' => implode(', ', array_column($p['right'] ?? [], 'text')),
            'dictation', 'speaking' => $p['text'] ?? '—',
            'reading' => $p['translationVi'] ?? '—',
            default => '—',
        };
    }
}
