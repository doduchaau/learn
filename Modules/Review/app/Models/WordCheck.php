<?php

namespace Modules\Review\Models;

use Illuminate\Database\Eloquent\Model;

/** Người học đã tự kiểm tra một từ: biết rồi hay chưa. */
class WordCheck extends Model
{
    protected $fillable = ['user_id', 'word_id', 'known'];

    protected function casts(): array
    {
        return ['known' => 'boolean'];
    }

    /** @param  array<int, bool>  $results  id từ => đã biết hay chưa */
    public static function record(int $userId, array $results): void
    {
        foreach (array_chunk($results, 200, true) as $chunk) {
            self::upsert(
                collect($chunk)->map(fn (bool $known, int $wordId) => [
                    'user_id' => $userId, 'word_id' => $wordId, 'known' => $known,
                ])->values()->all(),
                ['user_id', 'word_id'],
                ['known'],
            );
        }
    }
}
