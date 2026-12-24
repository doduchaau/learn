<?php

namespace Modules\Exam\Models;

use Illuminate\Database\Eloquent\Model;

/** Lời giải của một câu trong đề TOEIC. Để riêng khỏi nội dung đề nên không thể lộ lúc đang thi. */
class ToeicLesson extends Model
{
    protected $fillable = ['mock_exam_id', 'no', 'body'];

    protected function casts(): array
    {
        return ['body' => 'array', 'no' => 'integer'];
    }
}
