<?php

namespace Modules\Content\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Sentence extends Model
{
    protected $fillable = [
        'language', 'level_id', 'text', 'reading', 'translation_vi', 'word_id', 'audio_path', 'source', 'chunks', 'key',
    ];

    protected function casts(): array
    {
        return ['chunks' => 'array'];
    }

    public function word(): BelongsTo
    {
        return $this->belongsTo(Word::class);
    }

    public function scopeLanguage(Builder $query, string $language): Builder
    {
        return $query->where('language', $language);
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'levelId' => $this->level_id,
            'text' => $this->text,
            'reading' => $this->reading,
            'translationVi' => $this->translation_vi,
            'wordId' => $this->word_id,
            'source' => $this->source,
        ];
    }
}
