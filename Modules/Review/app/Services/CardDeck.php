<?php

namespace Modules\Review\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;
use Modules\Review\Models\Card;
use Modules\Review\Models\ReviewLog;
use Modules\Review\Models\WordCheck;

/**
 * Bộ thẻ của một người học ở một ngôn ngữ.
 *
 * Nhập từ không sinh thẻ ngay (hàng nghìn từ × từng người × ba chiều hỏi). Thẻ tạo dần:
 * từ được chọn làm từ mới thì có thẻ `recognize`; nhớ được chiều đó rồi, hôm sau mới mở
 * hai chiều khó hơn là `recall` và `listen`.
 */
class CardDeck
{
    private const DIRECTIONS = ['recognize', 'recall', 'listen'];

    public function __construct(private UserSetting $settings, private string $language) {}

    /** Hôm nay còn được mở bao nhiêu từ mới. */
    public function newWordCount(): int
    {
        return min($this->remainingToday(), $this->unseenWords()->count());
    }

    /** Thẻ của các từ mới hôm nay, theo đúng thứ tự học. Từ nào chưa có thẻ thì tạo. */
    public function newCards(): Collection
    {
        $wordIds = $this->unseenWords()->learningOrder()->limit($this->remainingToday())->pluck('words.id');
        $userId = $this->settings->user_id;

        $withCard = Card::forUser($userId, $this->language)->whereIn('word_id', $wordIds)->pluck('word_id');
        $this->createCards($wordIds->diff($withCard), ['recognize'], now());

        return Card::forUser($userId, $this->language)->fresh()
            ->whereIn('word_id', $wordIds)->get()
            ->unique('word_id')
            ->sortBy(fn (Card $card) => $wordIds->search($card->word_id))
            ->values();
    }

    /** Gọi sau mỗi lần chấm: thẻ đã vào nhịp ôn thì mở nốt các chiều hỏi còn lại từ ngày mai. */
    public function unlockDirections(Card $card): void
    {
        if ($card->state === 'review') {
            $this->createCards(collect([$card->word_id]), self::DIRECTIONS, now()->addDay()->startOfDay());
        }
    }

    /**
     * Ngày học đầu tiên của từng từ, tính từ lịch sử chấm.
     *
     * @return Collection<string, int> ngày => số từ mới
     */
    public static function newWordsByDay(int $userId, string $language, Carbon $since): Collection
    {
        return ReviewLog::query()
            ->join('cards', 'cards.id', '=', 'review_logs.card_id')
            ->where('review_logs.user_id', $userId)
            ->where('review_logs.language', $language)
            ->groupBy('cards.word_id')
            ->selectRaw('min(review_logs.reviewed_at) as first_seen')
            ->havingRaw('min(review_logs.reviewed_at) >= ?', [$since->toDateTimeString()])
            ->pluck('first_seen')
            ->countBy(fn (string $at) => Carbon::parse($at)->toDateString());
    }

    public function remainingToday(): int
    {
        $learnedToday = self::newWordsByDay($this->settings->user_id, $this->language, now()->startOfDay())->sum();

        return max(0, ($this->settings->new_per_day[$this->language] ?? 10) - $learnedToday);
    }

    /**
     * Từ chưa học, tính từ cấp hiện tại trở lên. Cấp thấp hơn coi như đã biết,
     * trừ những từ mà bài dò cho thấy là chưa.
     */
    public function unseenWords(): Builder
    {
        $levelId = $this->settings->level_ids[$this->language] ?? null;
        $fromOrder = $levelId ? Level::whereKey($levelId)->value('order') : null;

        $checked = fn (bool $known) => WordCheck::where('user_id', $this->settings->user_id)
            ->where('known', $known)->select('word_id');

        return Word::language($this->language)
            ->when($fromOrder, fn (Builder $query) => $query->where(fn (Builder $either) => $either
                ->whereIn('level_id', Level::where('language', $this->language)
                    ->where('order', '>=', $fromOrder)->select('id'))
                ->orWhereIn('id', $checked(false))))
            ->whereNotIn('id', $checked(true))
            ->whereNotIn('id', Card::forUser($this->settings->user_id, $this->language)
                ->where('state', '!=', 'new')->select('word_id'));
    }

    /** Khoá duy nhất (user, word, direction) lo phần trùng, kể cả khi mở hai tab cùng lúc. */
    private function createCards(Collection $wordIds, array $directions, Carbon $dueAt): void
    {
        $rows = $wordIds->crossJoin($directions)->map(fn (array $pair) => [
            'user_id' => $this->settings->user_id,
            'language' => $this->language,
            'word_id' => $pair[0],
            'direction' => $pair[1],
            'state' => 'new',
            'due_at' => $dueAt,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if ($rows->isNotEmpty()) {
            Card::insertOrIgnore($rows->all());
        }
    }
}
