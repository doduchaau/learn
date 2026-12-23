<?php

namespace Modules\Content\Services\Import;

use Illuminate\Support\Facades\DB;
use Modules\Content\Models\Level;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;

/**
 * Nhập câu ví dụ, tự soạn hoặc lấy từ Tatoeba.
 * Trong file, `|` ngăn các cụm và `[ ]` đánh dấu từ mà câu minh hoạ: `我|[喜欢]|吃|苹果。`
 * Câu Tatoeba có thêm cột `ref` ("cmn:1277,eng:1287,vie:5662") là số của câu gốc và các bản dịch.
 */
class SentenceImporter
{
    /** @param  list<array{level: string, text: string, reading?: string, translation_vi: string, ref?: string}>  $rows */
    public function import(string $language, array $rows): int
    {
        $levels = Level::where('language', $language)->pluck('id', 'code');
        $words = Word::language($language)->pluck('id', 'term')->mapWithKeys(
            fn (int $id, string $term) => [mb_strtolower($term) => $id],
        );
        // Câu đã có thì ghi đè lên đúng dòng đó, dù trước đây nhập từ đâu.
        $existing = Sentence::language($language)->get(['id', 'text', 'key']);
        $byText = $existing->pluck('id', 'text');
        $byKey = $existing->whereNotNull('key')->pluck('id', 'key');

        $new = [];
        $old = [];
        foreach ($rows as $row) {
            preg_match('/\[(.+?)\]/u', $row['text'], $target);
            $chunks = explode('|', str_replace(['[', ']'], '', $row['text']));
            $text = implode($language === 'zh' ? '' : ' ', $chunks);
            $ref = $row['ref'] ?? null;
            $key = $ref ? 'tatoeba:'.explode(':', explode(',', $ref)[0])[1] : null;

            // Trùng câu tự soạn thì giữ câu tự soạn: bản dịch và từ đích của nó đã chọn tay.
            if ($key && ! isset($byKey[$key]) && isset($byText[$text])) {
                continue;
            }

            $values = [
                'language' => $language,
                'level_id' => $levels[$row['level']],
                'text' => $text,
                'reading' => $row['reading'] ?? null,
                'translation_vi' => $row['translation_vi'],
                'word_id' => $words[mb_strtolower($target[1] ?? '')] ?? null,
                'chunks' => json_encode($chunks, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'source' => $ref ? 'Tatoeba '.preg_replace('/[a-z]+:(\d+),?/', '#$1 ', $ref) : 'Tự soạn',
                'key' => $key,
                'created_at' => now(),
                'updated_at' => now(),
            ];
            $values['source'] = trim($values['source']);

            $id = $byKey[$key ?? ''] ?? $byText[$text] ?? null;
            $id ? $old[] = ['id' => $id] + $values : $new[$key ?? $text] = $values;
        }

        DB::transaction(function () use ($new, $old) {
            foreach (array_chunk(array_values($new), 50) as $chunk) {
                Sentence::insert($chunk);
            }
            foreach (array_chunk($old, 50) as $chunk) {
                Sentence::upsert($chunk, ['id'], array_diff(array_keys($chunk[0]), ['id', 'created_at']));
            }
        });

        return count($new) + count($old);
    }
}
