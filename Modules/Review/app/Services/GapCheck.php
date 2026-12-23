<?php

namespace Modules\Review\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;
use Modules\Review\Models\Card;
use Modules\Review\Models\WordCheck;

/**
 * Dò lỗ hổng: hỏi nhanh từ của các cấp dưới, vốn được coi là đã biết khi xếp cấp.
 * Sai từ nào thì từ đó vào hàng từ mới. Mỗi từ chỉ hỏi một lần.
 */
class GapCheck
{
    public const PER_ROUND = 20;

    public function __construct(private UserSetting $settings, private string $language) {}

    public function remaining(): int
    {
        return $this->uncheckedWords()->count();
    }

    /** @return Collection<int, Exercise> */
    public function questions(): Collection
    {
        $wordIds = $this->uncheckedWords()->learningOrder()->limit(self::PER_ROUND)->pluck('id');

        return $this->questionsFor($wordIds)->get()->sortBy(fn (Exercise $e) => $wordIds->search($e->word_id))->values();
    }

    /**
     * @param  array<int, int|null>  $answers  id câu => đáp án đã chọn, null là không biết
     * @return array{total: int, missed: Collection<int, Word>}
     */
    public function grade(array $answers): array
    {
        // Chỉ nhận câu của từ còn được hỏi: gửi lại lần hai thì không ghi đè kết quả cũ.
        $asked = $this->questionsFor($this->uncheckedWords()->select('id'))->whereIn('id', array_keys($answers))->get();

        $results = $asked->mapWithKeys(fn (Exercise $e) => [
            $e->word_id => $answers[$e->id] === $e->payload['answerIndex'],
        ])->all();
        WordCheck::record($this->settings->user_id, $results);

        return [
            'total' => count($results),
            'missed' => Word::whereIn('id', array_keys($results, false, true))->learningOrder()->get(),
        ];
    }

    private function questionsFor(Collection|Builder $wordIds): Builder
    {
        return $this->bank()->whereIn('word_id', $wordIds);
    }

    private function bank(): Builder
    {
        return Exercise::language($this->language)->where('type', 'multiple_choice')->where('key', 'like', 'mc:%');
    }

    private function uncheckedWords(): Builder
    {
        $path = new LevelPath($this->settings, $this->language);
        $userId = $this->settings->user_id;

        return Word::language($this->language)
            ->whereIn('level_id', $path->levels->where('order', '<', $path->current()?->order ?? 0)->pluck('id'))
            ->whereIn('id', $this->bank()->select('word_id'))
            ->whereNotIn('id', WordCheck::where('user_id', $userId)->select('word_id'))
            ->whereNotIn('id', Card::forUser($userId, $this->language)->where('state', '!=', 'new')->select('word_id'));
    }
}
