<?php

namespace Modules\Practice\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;

/**
 * Chọn bài tập cho một người học trong một ngày.
 * Ưu tiên bài luyện những từ người đó đã có thẻ, rồi tới bài trong tầm cấp hiện tại,
 * cuối cùng mới tới bài cao hơn cấp. Trong ngày mở lại vẫn ra bộ đó, sang ngày thì đổi.
 */
class ExerciseSet
{
    /** Trang Bài tập: mỗi dạng một lượt vừa sức. */
    private const PRACTICE = [
        'multiple_choice' => 10, 'fill_blank' => 10, 'sentence_order' => 10, 'matching' => 5,
        'listening' => 10, 'dictation' => 10, 'grammar' => 10, 'reading' => 3, 'speaking' => 10,
    ];

    /** Phần bài tập trong phiên học ngày: ngắn thôi, còn ôn thẻ và từ mới nữa. */
    private const SESSION = [
        'multiple_choice' => 4, 'fill_blank' => 3, 'sentence_order' => 2, 'matching' => 1, 'listening' => 1, 'dictation' => 1, 'grammar' => 1,
    ];

    /** Ôn theo chủ đề: chỉ những dạng bám vào một từ cụ thể. */
    private const TOPIC = ['multiple_choice' => 6, 'fill_blank' => 4, 'sentence_order' => 2, 'listening' => 2];

    private const TYPING = 10;

    /** Lấy dư ngần này lần rồi mới bỏ trùng từ: một từ có tới ba câu trắc nghiệm, bốn câu điền từ. */
    private const SPARE = 5;

    public function __construct(private UserSetting $settings, private string $language) {}

    public function forPractice(): Collection
    {
        return $this->pick(self::PRACTICE);
    }

    public function forSession(): Collection
    {
        return $this->pick(self::SESSION);
    }

    /** Bài tập về các từ của một chủ đề, không vượt quá cấp đang học. */
    public function forTopic(string $topic): Collection
    {
        $words = Word::language($this->language)->where('topic', $topic)
            ->whereIn('level_id', Level::where('language', $this->language)->where('order', '<=', $this->levelOrder())->select('id'));

        return $this->pick(self::TOPIC, fn (Builder $query) => $query->whereIn('word_id', $words->select('id')));
    }

    /** Từ cho bài gõ đáp án. Bỏ từ có hai cách đọc vì không biết đòi gõ cách nào. */
    public function typingWords(): Collection
    {
        return Word::language($this->language)
            ->where('reading', 'not like', '%_/_%')
            ->orderByRaw($this->tierSql('words.id'), $this->tierBindings())
            ->orderByRaw($this->dailyShuffleSql('words.id'))
            ->limit(self::TYPING)->get();
    }

    /** @param  array<string, int>  $quota  dạng bài => số bài */
    private function pick(array $quota, ?callable $only = null): Collection
    {
        $byType = collect($quota)->map(fn (int $limit, string $type) => Exercise::language($this->language)
            ->where('type', $type)
            ->when($only !== null, $only ?? fn () => null)
            ->orderByRaw($this->tierSql('exercises.word_id'), $this->tierBindings())
            ->orderByRaw($this->dailyShuffleSql('exercises.id'))
            ->limit($limit * self::SPARE)->get()
            // Một từ chỉ hỏi một câu mỗi dạng; bài đọc không gắn với từ nào thì để nguyên.
            ->unique(fn (Exercise $e) => $e->word_id ?? "e{$e->id}")->take($limit)->values());

        // Xen kẽ các dạng để không phải làm mười câu trắc nghiệm liền một mạch.
        return collect(range(0, max($quota) - 1))
            ->flatMap(fn (int $i) => $byType->map(fn (Collection $list) => $list->get($i))->filter()->values());
    }

    private function tierSql(string $wordColumn): string
    {
        return "case when $wordColumn in (select word_id from cards where user_id = ? and language = ?) then 0
            when level_id in (select id from levels where language = ? and `order` <= ?) then 1 else 2 end";
    }

    private function tierBindings(): array
    {
        return [$this->settings->user_id, $this->language, $this->language, $this->levelOrder()];
    }

    private function levelOrder(): int
    {
        $levelId = $this->settings->level_ids[$this->language] ?? null;

        return $levelId ? Level::whereKey($levelId)->value('order') : 1;
    }

    private function dailyShuffleSql(string $column): string
    {
        $seed = (int) now()->format('z') + 1;

        return "($column * 7919 + $column * $column * $seed) % 10007, $column";
    }
}
