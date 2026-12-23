<?php

namespace Modules\Review\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;
use Modules\Review\Models\Card;

/**
 * Ôn chọn lọc, ngoài lịch hằng ngày: từ khó (thẻ quên nhiều lần) và ôn theo chủ đề.
 * Chỉ lấy thẻ đã học; chấm xong vẫn cập nhật lịch FSRS như bình thường.
 */
class FocusReview
{
    public const TOPICS = ['Công việc', 'IT', 'Du lịch', 'Ăn uống'];

    /** Quên từ ngần này lần trở lên thì coi là từ khó. */
    private const HARD_LAPSES = 2;

    private const PER_ROUND = 30;

    public function __construct(private UserSetting $settings, private string $language) {}

    /** @return Collection<int, Card> */
    public function hardCards(): Collection
    {
        return $this->round($this->hard());
    }

    /** @return Collection<int, Card> */
    public function topicCards(string $topic): Collection
    {
        return $this->round($this->ofTopic($topic));
    }

    /** @return array{hard: int, topics: list<array{name: string, cards: int}>} số thẻ ôn được của từng mục */
    public function summary(): array
    {
        return [
            'hard' => $this->hard()->count(),
            'topics' => array_map(
                fn (string $topic) => ['name' => $topic, 'cards' => $this->ofTopic($topic)->count()],
                self::TOPICS,
            ),
        ];
    }

    private function hard(): Builder
    {
        return $this->learned()->where('lapses', '>=', self::HARD_LAPSES);
    }

    private function ofTopic(string $topic): Builder
    {
        return $this->learned()
            ->whereIn('word_id', Word::language($this->language)->where('topic', $topic)->select('id'));
    }

    private function learned(): Builder
    {
        return Card::forUser($this->settings->user_id, $this->language)->where('state', '!=', 'new');
    }

    /** Thẻ gần hạn nhất trước; vừa chấm xong thì hạn lùi ra sau, nên lượt kế gặp thẻ khác. */
    private function round(Builder $cards): Collection
    {
        return $cards->orderBy('due_at')->orderBy('id')->limit(self::PER_ROUND)->get();
    }
}
