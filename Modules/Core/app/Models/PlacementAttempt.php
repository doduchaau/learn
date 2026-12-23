<?php

namespace Modules\Core\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Modules\Content\Models\Level;

/** Một lượt làm bài kiểm tra đầu vào. */
class PlacementAttempt extends Model
{
    protected $fillable = [
        'user_id', 'language', 'level_id', 'correct', 'total', 'by_level', 'skipped', 'finished_at',
    ];

    protected function casts(): array
    {
        return ['by_level' => 'array', 'skipped' => 'boolean', 'finished_at' => 'datetime'];
    }

    public function level(): BelongsTo
    {
        return $this->belongsTo(Level::class);
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'levelId' => $this->level_id,
            'levelLabel' => $this->level?->label,
            'correct' => $this->correct,
            'total' => $this->total,
            'byLevel' => $this->by_level,
            'skipped' => $this->skipped,
            'finishedAt' => $this->finished_at->toDateString(),
        ];
    }
}
