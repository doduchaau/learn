<?php

namespace Modules\Review\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use Modules\Review\Models\Card;
use Modules\Review\Models\WordCheck;

/**
 * Vị trí của người học trên thang cấp, và việc lên cấp.
 * Lên cấp khi đủ cả hai: nhớ đủ tỷ lệ từ của cấp, và đạt bài kiểm tra cuối cấp.
 */
class LevelPath
{
    /** @var Collection<int, Level> xếp từ thấp lên cao, kèm words_count */
    public readonly Collection $levels;

    public function __construct(private UserSetting $settings, private string $language)
    {
        $this->levels = Level::where('language', $language)->withCount('words')->orderBy('order')->get();
    }

    public function isPlaced(): bool
    {
        return isset($this->settings->level_ids[$this->language]);
    }

    /** Chưa xếp cấp thì học từ cấp thấp nhất. */
    public function current(): ?Level
    {
        return $this->levels->firstWhere('id', $this->settings->level_ids[$this->language] ?? null)
            ?? $this->levels->first();
    }

    public function next(): ?Level
    {
        return $this->levels->firstWhere('order', '>', $this->current()?->order);
    }

    /** Từ đã nhớ: có thẻ vào nhịp ôn dài ngày, hoặc đã kiểm tra là biết rồi. */
    public function rememberedWords(): Builder
    {
        $userId = $this->settings->user_id;

        return Word::language($this->language)->where(fn (Builder $query) => $query
            ->whereIn('words.id', Card::forUser($userId, $this->language)->where('state', 'review')->select('word_id'))
            ->orWhereIn('words.id', WordCheck::where('user_id', $userId)->where('known', true)->select('word_id')));
    }

    /** Phải nhớ bao nhiêu từ của cấp thì đủ lên cấp. */
    public function wordsNeeded(Level $level): int
    {
        return (int) ceil($level->words_count * $this->settings->mastery_threshold / 100);
    }

    public function finalExam(Level $level): ?ExamTemplate
    {
        return ExamTemplate::language($this->language)
            ->where('level_code', $level->code)->where('is_final', true)->first();
    }

    /** Điểm cao nhất ở bài cuối cấp, tính theo phần trăm. */
    public function bestScore(?ExamTemplate $exam): ?int
    {
        if ($exam === null) {
            return null;
        }
        $best = ExamAttempt::forUser($this->settings->user_id, $this->language)
            ->where('template_id', $exam->id)->selectRaw('max(score * 100.0 / total_score) as best')->value('best');

        return $best === null ? null : (int) floor($best + 1e-6);
    }

    /** Đủ điều kiện thì lên một cấp. Trả về cấp mới, hoặc null nếu chưa đủ. */
    public function tryLevelUp(): ?Level
    {
        $level = $this->current();
        $next = $this->next();

        // Cấp sau chưa có từ vựng thì ở lại: lên đó cũng không có gì để học.
        if (! $level || ! $next || $level->words_count === 0 || $next->words_count === 0) {
            return null;
        }
        if ($this->rememberedWords()->where('level_id', $level->id)->count() < $this->wordsNeeded($level)
            || ($this->bestScore($this->finalExam($level)) ?? -1) < $this->settings->exam_threshold) {
            return null;
        }

        // Từ chưa kịp học ở cấp cũ vẫn phải học: đánh dấu chưa biết để nó không bị bỏ qua.
        $leftover = (new CardDeck($this->settings, $this->language))->unseenWords()
            ->where('level_id', $level->id)->pluck('id');
        WordCheck::record($this->settings->user_id, $leftover->mapWithKeys(fn (int $id) => [$id => false])->all());

        $this->settings->update([
            'level_ids' => [...($this->settings->level_ids ?? []), $this->language => $next->id],
            'level_ups' => [
                ...($this->settings->level_ups ?? []),
                $this->language => ['to' => $next->label, 'on' => now()->toDateString()],
            ],
        ]);

        return $next;
    }
}
