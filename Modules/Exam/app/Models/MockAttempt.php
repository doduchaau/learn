<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\File;
use Modules\Exam\Services\MockGrader;
use Modules\Exam\Services\MockPaper;

class MockAttempt extends Model
{
    /** Hết giờ rồi vẫn nhận bài trễ ngần này giây, bù cho mạng chậm. */
    private const GRACE = 60;

    protected $fillable = [
        'user_id', 'mock_exam_id', 'language', 'content', 'answers', 'self_scores',
        'scores', 'total', 'passed', 'started_at', 'expires_at', 'finished_at',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array', 'answers' => 'array', 'self_scores' => 'array', 'scores' => 'array',
            'passed' => 'boolean', 'started_at' => 'datetime', 'expires_at' => 'datetime', 'finished_at' => 'datetime',
        ];
    }

    public function exam(): BelongsTo
    {
        return $this->belongsTo(MockExam::class, 'mock_exam_id');
    }

    public function scopeForUser(Builder $query, int $userId, string $language): Builder
    {
        return $query->where('user_id', $userId)->where('language', $language);
    }

    public function scopeRunning(Builder $query): Builder
    {
        return $query->whereNull('finished_at');
    }

    /** Lưu bài đang làm. Đã nộp hoặc quá giờ thì không nhận nữa. */
    public function saveAnswers(array $answers): void
    {
        if ($this->isOpen()) {
            $this->update(['answers' => MockGrader::clean($this->content, $answers)]);
        }
    }

    public function isOpen(): bool
    {
        return $this->finished_at === null && now()->lte($this->expires_at->copy()->addSeconds(self::GRACE));
    }

    /** Bài nói được ghi thành file; có file tức là đã trả lời. */
    public function recordingPath(int $no): string
    {
        return config('exam.recordings')."/{$this->id}/$no.webm";
    }

    /** @return list<int> số các câu nói đã ghi âm */
    public function recorded(): array
    {
        $numbers = [];
        foreach (MockPaper::items($this->content) as $no => ['part' => $part]) {
            if ($part['kind'] === 'speech' && File::exists($this->recordingPath($no))) {
                $numbers[] = $no;
            }
        }

        return $numbers;
    }

    public function finish(): void
    {
        if ($this->finished_at === null) {
            // Gộp lúc nộp chứ không lúc tải file lên: hai lần ghi cùng lúc sẽ đè mất câu trả lời của nhau.
            $this->answers = $this->answers + array_fill_keys($this->recorded(), 'ghi-am');
            $this->update(['finished_at' => now()->min($this->expires_at)] + $this->graded());
        }
    }

    /** Lượt bỏ dở mà hết giờ thì nộp thay, với những gì đã lưu. */
    public function finishIfOverdue(): void
    {
        if (now()->gt($this->expires_at->copy()->addSeconds(self::GRACE))) {
            $this->finish();
        }
    }

    /** @param  array<int, int|list<int>>  $scores  số câu => phần trăm (HSK) hoặc điểm từng tiêu chí (TOEIC) */
    public function selfGrade(array $scores): void
    {
        $this->self_scores = $scores + $this->self_scores;
        $this->update($this->graded());
    }

    private function graded(): array
    {
        return MockGrader::grade($this->content, $this->answers, $this->self_scores);
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'examId' => $this->mock_exam_id,
            'title' => $this->exam->title,
            'levelCode' => $this->exam->level_code,
            'isSample' => $this->exam->is_sample,
            'scores' => $this->scores,
            'total' => $this->total,
            'passed' => $this->passed,
            'finishedAt' => $this->finished_at?->toDateString(),
            'waiting' => $this->finished_at ? MockGrader::waiting($this->content, $this->answers, $this->self_scores) : [],
        ];
    }
}
