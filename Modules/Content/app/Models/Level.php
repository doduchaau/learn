<?php

namespace Modules\Content\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Level extends Model
{
    protected $fillable = ['language', 'code', 'label', 'order', 'vocab_total', 'char_total'];

    protected function casts(): array
    {
        return ['order' => 'integer', 'vocab_total' => 'integer', 'char_total' => 'integer'];
    }

    public function words(): HasMany
    {
        return $this->hasMany(Word::class);
    }

    /** Hình dạng mà React đang đợi (xem Level trong lib/types.ts). */
    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'code' => $this->code,
            'label' => $this->label,
            'order' => $this->order,
            'vocabTotal' => $this->vocab_total,
            'charTotal' => $this->char_total,
        ];
    }
}
