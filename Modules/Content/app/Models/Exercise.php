<?php

namespace Modules\Content\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Exercise extends Model
{
    protected $fillable = ['language', 'level_id', 'type', 'payload', 'key', 'word_id'];

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }

    public function scopeLanguage(Builder $query, string $language): Builder
    {
        return $query->where('language', $language);
    }

    /**
     * Trắc nghiệm hỏi nghĩa của từ, mỗi từ một câu. Đề kiểm tra chỉ lấy loại này:
     * thêm câu hỏi ngược hay hỏi pinyin thì một từ bị hỏi hai lần, câu này lộ đáp án câu kia.
     */
    public function scopeMeaningChoice(Builder $query): Builder
    {
        return $query->where('type', 'multiple_choice')
            ->where(fn (Builder $any) => $any->whereNull('key')->orWhere('key', 'like', 'mc:%'));
    }

    /**
     * Xáo theo `$seed`: cùng seed thì cùng thứ tự, nên lúc chấm server dựng lại được đúng đề đã ra.
     */
    public function scopeShuffled(Builder $query, int $seed): Builder
    {
        $n = $seed + 1;

        return $query->orderByRaw("(id * 7919 + id * id * $n) % 10007")->orderBy('id');
    }

    /**
     * React đọc loại bài ngay trong payload (`payload.type`), nên gộp lại ở đây
     * thay vì bắt phía giao diện tự ghép hai trường.
     */
    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'language' => $this->language,
            'levelId' => $this->level_id,
            'payload' => ['type' => $this->type] + $this->payload,
        ];
    }
}
