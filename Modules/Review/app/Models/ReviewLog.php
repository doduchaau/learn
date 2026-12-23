<?php

namespace Modules\Review\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReviewLog extends Model
{
    protected $fillable = ['card_id', 'user_id', 'language', 'rating', 'duration_ms', 'reviewed_at'];

    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime', 'duration_ms' => 'integer'];
    }

    public function card(): BelongsTo
    {
        return $this->belongsTo(Card::class);
    }
}
