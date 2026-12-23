<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExamAttempt extends Model
{
    protected $fillable = [
        'user_id', 'template_id', 'language', 'score', 'total_score', 'passed', 'by_section', 'finished_at',
    ];

    protected function casts(): array
    {
        return ['by_section' => 'array', 'passed' => 'boolean', 'finished_at' => 'datetime'];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ExamTemplate::class, 'template_id');
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'templateId' => $this->template_id,
            'templateName' => $this->template?->name ?? '—',
            'language' => $this->language,
            'score' => $this->score,
            'totalScore' => $this->total_score,
            'passed' => $this->passed,
            'finishedAt' => $this->finished_at->toDateString(),
            'bySection' => $this->by_section,
        ];
    }
}
