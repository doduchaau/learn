<?php

namespace Modules\Stats\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Models\UserSetting;
use Modules\Review\Services\CardDeck;
use Modules\Review\Services\GapCheck;
use Modules\Review\Services\LevelPath;

/** Số liệu cho trang Lộ trình và ô tóm tắt ở trang Hôm nay. */
class Roadmap
{
    /** Lời chúc lên cấp hiện ở trang Hôm nay trong mấy ngày. */
    private const LEVEL_UP_DAYS = 7;

    private LevelPath $path;

    private CardDeck $deck;

    public function __construct(private UserSetting $settings, private string $language)
    {
        $this->path = new LevelPath($settings, $language);
        $this->deck = new CardDeck($settings, $language);
    }

    /** Tóm tắt cấp đang học. */
    public function summary(): array
    {
        $level = $this->path->current();
        $next = $this->path->next();
        $exam = $level ? $this->path->finalExam($level) : null;
        $best = $this->path->bestScore($exam);
        $levelUp = $this->settings->level_ups[$this->language] ?? null;

        return [
            'placed' => $this->path->isPlaced(),
            'levelLabel' => $level?->label ?? '—',
            'remembered' => $level ? $this->path->rememberedWords()->where('level_id', $level->id)->count() : 0,
            'total' => $level?->words_count ?? 0,
            'needed' => $level ? $this->path->wordsNeeded($level) : 0,
            'examId' => $exam?->id,
            'examBest' => $best,
            'examPassed' => $best !== null && $best >= $this->settings->exam_threshold,
            'nextLabel' => $next?->label,
            'nextReady' => ($next?->words_count ?? 0) > 0,
            'gapRemaining' => (new GapCheck($this->settings, $this->language))->remaining(),
            'levelUp' => $levelUp && Carbon::parse($levelUp['on'])->diffInDays(now()) < self::LEVEL_UP_DAYS
                ? $levelUp['to'] : null,
        ];
    }

    public function full(): array
    {
        $level = $this->path->current();
        $lowerFirst = $level
            ? $this->deck->unseenWords()->whereIn('level_id', $this->path->levels->where('order', '<', $level->order)->pluck('id'))->count()
            : 0;

        return [
            ...$this->summary(),
            'masteryThreshold' => $this->settings->mastery_threshold,
            'examThreshold' => $this->settings->exam_threshold,
            'newPerDay' => $this->settings->new_per_day[$this->language] ?? 10,
            // Từ cấp dưới chưa biết được dạy trước từ của cấp này.
            'lowerFirst' => $lowerFirst,
            'levels' => $this->levels($level),
            'stages' => $level ? $this->stages($level, $lowerFirst) : [],
        ];
    }

    private function levels(?Level $current): array
    {
        $remembered = $this->path->rememberedWords()->groupBy('level_id')
            ->selectRaw('level_id, count(*) as n')->pluck('n', 'level_id');

        return $this->path->levels->map(fn (Level $level) => [
            'id' => $level->id,
            'label' => $level->label,
            'total' => $level->words_count,
            'remembered' => (int) ($remembered[$level->id] ?? 0),
            'status' => match (true) {
                $level->id === $current?->id => 'current',
                $level->order < $current->order => 'below',
                $level->words_count === 0 => 'empty',
                default => 'ahead',
            },
        ])->values()->all();
    }

    private function stages(Level $level, int $wordsBefore): array
    {
        $count = fn ($query): Collection => $query->where('level_id', $level->id)
            ->groupBy('stage')->selectRaw('stage, count(*) as n')->pluck('n', 'stage');
        $unseen = $count($this->deck->unseenWords());
        $remembered = $count($this->path->rememberedWords());

        $stages = [];
        foreach (Word::where('level_id', $level->id)->whereNotNull('stage')->learningOrder()->get(['id', 'term', 'stage'])->groupBy('stage') as $number => $words) {
            $left = (int) ($unseen[$number] ?? 0);
            $wordsBefore += $left;
            $stages[] = [
                'number' => $number,
                'total' => $words->count(),
                'unseen' => $left,
                'remembered' => (int) ($remembered[$number] ?? 0),
                'sample' => $words->take(6)->pluck('term')->all(),
                // Ngày gặp từ mới cuối cùng của chặng, nếu ngày nào cũng học đủ.
                'finishOn' => $left > 0 ? $this->dayReaching($wordsBefore) : null,
            ];
        }

        return $stages;
    }

    private function dayReaching(int $words): ?string
    {
        $perDay = $this->settings->new_per_day[$this->language] ?? 10;
        if ($perDay === 0) {
            return null;
        }

        return now()->addDays((int) ceil(max(0, $words - $this->deck->remainingToday()) / $perDay))->toDateString();
    }
}
