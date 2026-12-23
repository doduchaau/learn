<?php

namespace Modules\Content\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class GrammarPoint extends Model
{
    protected $fillable = ['language', 'level_id', 'title', 'explanation_vi', 'examples'];

    protected function casts(): array
    {
        return ['examples' => 'array'];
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
            'title' => $this->title,
            'explanationVi' => $this->explanation_vi,
            'examples' => $this->examples,
        ];
    }
}
