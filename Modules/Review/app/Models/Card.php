<?php

namespace Modules\Review\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Content\Models\Word;

class Card extends Model
{
    protected $fillable = [
        'user_id', 'language', 'word_id', 'direction', 'state',
        'stability', 'difficulty', 'due_at', 'reps', 'lapses',
    ];

    protected function casts(): array
    {
        return [
            'due_at' => 'datetime',
            'stability' => 'float',
            'difficulty' => 'float',
            'reps' => 'integer',
            'lapses' => 'integer',
        ];
    }

    public function word(): BelongsTo
    {
        return $this->belongsTo(Word::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(ReviewLog::class);
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    /**
     * Thẻ tới hạn: hạn ôn đã qua và từ đó đã học rồi.
     * Gồm cả chiều hỏi mới mở của một từ cũ — nó còn `new` nhưng từ thì không mới nữa,
     * nên tính vào phần ôn chứ không chiếm chỗ của từ mới.
     */
    public function scopeDue(Builder $query): Builder
    {
        return $query->where('due_at', '<=', now())->where(fn (Builder $q) => $q
            ->where('state', '!=', 'new')
            ->orWhereExists(fn ($sub) => $sub->selectRaw('1')->from('cards as learned')
                ->whereColumn('learned.user_id', 'cards.user_id')
                ->whereColumn('learned.word_id', 'cards.word_id')
                ->where('learned.state', '!=', 'new')));
    }

    public function scopeFresh(Builder $query): Builder
    {
        return $query->where('state', 'new');
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'userId' => $this->user_id,
            'language' => $this->language,
            'wordId' => $this->word_id,
            'direction' => $this->direction,
            'state' => $this->state,
            'stability' => $this->stability,
            'difficulty' => $this->difficulty,
            'dueAt' => $this->due_at->toIso8601String(),
            'reps' => $this->reps,
            'lapses' => $this->lapses,
        ];
    }
}
