<?php

namespace Modules\Content\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Word extends Model
{
    protected $fillable = [
        'language', 'level_id', 'term', 'reading', 'meaning_vi', 'meaning_en',
        'topic', 'extra', 'source', 'reviewed_at', 'reported_at', 'frequency_rank',
    ];

    protected function casts(): array
    {
        return ['extra' => 'array', 'reviewed_at' => 'date', 'reported_at' => 'datetime'];
    }

    public function level(): BelongsTo
    {
        return $this->belongsTo(Level::class);
    }

    public function scopeLanguage(Builder $query, string $language): Builder
    {
        return $query->where('language', $language);
    }

    /** Tìm theo chữ, phiên âm hoặc nghĩa tiếng Việt. */
    public function scopeSearch(Builder $query, string $text): Builder
    {
        // `!` đứng trước % và _ để hai dấu này được tìm như chữ thường.
        $like = '%'.preg_replace('/[%_!]/', '!$0', mb_strtolower(trim($text))).'%';

        return $like === '%%' ? $query : $query->where(fn (Builder $any) => $any
            ->whereRaw("lower(term) like ? escape '!'", [$like])
            ->orWhereRaw("lower(reading) like ? escape '!'", [$like])
            ->orWhereRaw("lower(meaning_vi) like ? escape '!'", [$like]));
    }

    /** Nghĩa tiếng Việt chưa ai đọc lại. */
    public function scopeUnreviewed(Builder $query): Builder
    {
        return $query->whereNull('reviewed_at');
    }

    /**
     * Thứ tự học: hết cấp này mới sang cấp sau, hết chặng này mới sang chặng sau,
     * trong một chặng thì từ đã duyệt nghĩa đi trước.
     * Nguồn xếp theo bảng chữ cái, học y vậy thì cả tuần chỉ gặp từ vần A,
     * nên xáo theo id — xáo cố định, mở lại trang vẫn ra đúng thứ tự cũ.
     */
    public function scopeLearningOrder(Builder $query): Builder
    {
        return $query
            ->orderBy(Level::select('order')->whereColumn('levels.id', 'words.level_id'))
            ->orderByRaw('coalesce(words.stage, 9999)')
            ->orderByRaw('case when words.reviewed_at is null then 1 else 0 end')
            ->orderByRaw('(words.id * 7919) % 10007')
            ->orderBy('words.id');
    }

    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'levelId' => $this->level_id,
            'term' => $this->term,
            'reading' => $this->reading,
            'meaningVi' => $this->meaning_vi,
            'meaningEn' => $this->meaning_en,
            'topic' => $this->topic,
            'extra' => $this->extra,
            'source' => $this->source,
            'reviewedAt' => $this->reviewed_at?->toDateString(),
            'reported' => $this->reported_at !== null,
        ];
    }
}
