<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Core\Services\Learner;

class ExamTemplate extends Model
{
    protected $fillable = [
        'language', 'name', 'level_code', 'sections', 'duration_min', 'pass_score', 'total_score', 'is_final',
    ];

    protected function casts(): array
    {
        return ['sections' => 'array', 'is_final' => 'boolean'];
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(ExamAttempt::class, 'template_id');
    }

    public function scopeLanguage(Builder $query, string $language): Builder
    {
        return $query->where('language', $language);
    }

    /** Bài cuối cấp theo ngưỡng người học tự đặt trong Cài đặt. */
    public function passScore(): int
    {
        return $this->is_final
            ? (int) ceil($this->total_score * Learner::settings()->exam_threshold / 100)
            : $this->pass_score;
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'name' => $this->name,
            'levelCode' => $this->level_code,
            'sections' => $this->sections,
            'durationMin' => $this->duration_min,
            'passScore' => $this->passScore(),
            'totalScore' => $this->total_score,
            'isFinal' => $this->is_final,
        ];
    }
}
