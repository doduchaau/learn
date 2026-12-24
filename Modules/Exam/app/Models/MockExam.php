<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Exam\Services\Blueprints;

class MockExam extends Model
{
    protected $fillable = [
        'language', 'level_code', 'slug', 'title', 'source', 'is_sample', 'duration_min', 'question_count', 'content',
    ];

    protected function casts(): array
    {
        return ['content' => 'array', 'is_sample' => 'boolean'];
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(ToeicLesson::class);
    }

    public function scopeLanguage(Builder $query, string $language): Builder
    {
        return $query->where('language', $language);
    }

    /** Không kèm nội dung đề: đáp án chỉ lộ sau khi nộp. */
    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'levelCode' => $this->level_code,
            'title' => $this->title,
            'source' => $this->source,
            'isSample' => $this->is_sample,
            'durationMin' => $this->duration_min,
            'questionCount' => $this->question_count,
            'mediaBase' => Blueprints::isToeic($this->level_code)
                ? "/{$this->language}/mock/media/{$this->slug}/"
                : "/de-thi/{$this->slug}/",
        ];
    }
}
