<?php

namespace Modules\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSetting extends Model
{
    protected $fillable = [
        'user_id', 'level_ids', 'level_ups', 'new_per_day', 'review_cap', 'mastery_threshold', 'exam_threshold',
        'tts_enabled', 'show_pinyin_first', 'theme',
    ];

    protected function casts(): array
    {
        return [
            'level_ids' => 'array',
            'level_ups' => 'array',
            'new_per_day' => 'array',
            'review_cap' => 'array',
            'tts_enabled' => 'boolean',
            'show_pinyin_first' => 'boolean',
            'mastery_threshold' => 'integer',
            'exam_threshold' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function toPayload(): array
    {
        return [
            'levelIds' => $this->level_ids ?? [],
            'newPerDay' => $this->new_per_day,
            'reviewCap' => $this->review_cap,
            'masteryThreshold' => $this->mastery_threshold,
            'examThreshold' => $this->exam_threshold,
            'ttsEnabled' => $this->tts_enabled,
            'showPinyinFirst' => $this->show_pinyin_first,
            'theme' => $this->theme,
        ];
    }

    /** Mặc định cho người mới: khớp defaultSettings bên React. */
    public static function defaults(int $userId): array
    {
        return [
            'user_id' => $userId,
            // Chưa làm bài kiểm tra đầu vào thì chưa có cấp nào.
            'level_ids' => null,
            'new_per_day' => ['zh' => 10, 'en' => 10],
            'review_cap' => ['zh' => 120, 'en' => 120],
            'mastery_threshold' => 80,
            'exam_threshold' => 70,
            'tts_enabled' => true,
            'show_pinyin_first' => false,
            'theme' => 'system',
        ];
    }
}
