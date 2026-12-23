<?php

namespace Modules\Content\Services\Import;

use Illuminate\Support\Facades\DB;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use RuntimeException;

/**
 * Ghi danh sách từ vào bảng `words`.
 * Chạy lại bao nhiêu lần cũng được: từ đã có thì giữ nguyên id (nên không mất lịch ôn),
 * giữ nghĩa tiếng Việt và ngày duyệt; chỉ cập nhật phần lấy từ nguồn (nguồn không ghi chủ đề thì giữ chủ đề cũ).
 */
class WordImporter
{
    /**
     * @param  list<array{level: string, term: string, reading: string, meaning_vi: string, meaning_en: ?string, topic: ?string, extra: array, source: string, frequency_rank?: ?int}>  $rows
     * @return array{created: int, updated: int}
     */
    public function import(string $language, array $rows): array
    {
        $levels = Level::where('language', $language)->pluck('id', 'code');
        $result = ['created' => 0, 'updated' => 0];

        DB::transaction(function () use ($language, $rows, $levels, &$result) {
            $existing = Word::language($language)->get()
                ->keyBy(fn (Word $word) => mb_strtolower($word->term));

            $new = [];

            foreach ($rows as $row) {
                $levelId = $levels[$row['level']]
                    ?? throw new RuntimeException("Chưa có cấp {$row['level']}. Chạy `php artisan migrate --seed` trước.");

                $fromSource = [
                    'level_id' => $levelId,
                    'reading' => $row['reading'],
                    'meaning_en' => $row['meaning_en'],
                    'extra' => $row['extra'],
                    'source' => $row['source'],
                    'frequency_rank' => $row['frequency_rank'] ?? null,
                ];

                $word = $existing->get(mb_strtolower($row['term']));
                if ($word) {
                    $word->update([...$fromSource, 'topic' => $row['topic'] ?? $word->topic]);
                    $result['updated']++;

                    continue;
                }

                $new[] = [
                    ...$fromSource,
                    'extra' => json_encode($row['extra'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                    'language' => $language,
                    'term' => $row['term'],
                    'meaning_vi' => $row['meaning_vi'],
                    'topic' => $row['topic'],
                    // Nghĩa dịch nháp: để trống chờ người đọc lại.
                    'reviewed_at' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
                $result['created']++;
            }

            // Chèn theo lô: từng dòng một thì hơn hai nghìn từ mất cả chục giây.
            foreach (array_chunk($new, 50) as $chunk) {
                Word::insert($chunk);
            }
        });

        return $result;
    }
}
