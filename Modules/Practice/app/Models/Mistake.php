<?php

namespace Modules\Practice\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Mistake extends Model
{
    protected $fillable = [
        'user_id', 'language', 'exercise_id', 'word_id', 'kind', 'prompt',
        'your_answer', 'correct_answer', 'correct_streak', 'last_wrong_at',
    ];

    protected function casts(): array
    {
        return ['last_wrong_at' => 'date', 'correct_streak' => 'integer'];
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    /** Đủ 3 lần đúng liên tiếp là ra khỏi sổ. */
    public function scopeStillOpen(Builder $query): Builder
    {
        return $query->where('correct_streak', '<', 3);
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'exerciseId' => $this->exercise_id,
            'prompt' => $this->prompt,
            'yourAnswer' => $this->your_answer,
            'correctAnswer' => $this->correct_answer,
            'correctStreak' => $this->correct_streak,
            'lastWrongAt' => $this->last_wrong_at->toDateString(),
        ];
    }
}
