<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Modules\Exam\Services\MockGrader;
use Modules\Exam\Services\MockPaper;

/** Một lượt làm bài ngắn bốc ngẫu nhiên từ các đề TOEIC. Không giới hạn giờ, không tính lên cấp. */
class QuizAttempt extends Model
{
    protected $fillable = [
        'user_id', 'language', 'content', 'question_keys', 'answers', 'correct', 'total', 'finished_at',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array', 'question_keys' => 'array', 'answers' => 'array', 'finished_at' => 'datetime',
        ];
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    /** @param  array<int, mixed>  $answers  số câu => thứ tự đáp án đã chọn */
    public function saveAnswers(array $answers): void
    {
        if ($this->finished_at === null) {
            $this->update(['answers' => MockGrader::clean($this->content, $answers)]);
        }
    }

    public function finish(): void
    {
        if ($this->finished_at === null) {
            $this->update(['correct' => count(array_filter($this->marks())), 'finished_at' => now()]);
        }
    }

    /** @return array<int, bool> số câu => đúng hay sai */
    public function marks(): array
    {
        $marks = [];
        foreach (MockPaper::items($this->content) as $no => ['part' => $part, 'item' => $item]) {
            $marks[$no] = MockGrader::ratio($part, $item, $this->answers[$no] ?? null, null) === 1.0;
        }

        return $marks;
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'parts' => array_column($this->content['parts'], 'label'),
            'correct' => $this->correct,
            'total' => $this->total,
            'answered' => count($this->answers),
            'startedAt' => $this->created_at->toDateString(),
            'finishedAt' => $this->finished_at?->toDateString(),
        ];
    }
}
