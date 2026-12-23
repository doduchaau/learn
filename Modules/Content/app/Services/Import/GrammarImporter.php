<?php

namespace Modules\Content\Services\Import;

use Modules\Content\Models\GrammarPoint;
use Modules\Content\Models\Level;

/** Nhập các điểm ngữ pháp tự soạn. Trùng tên thì ghi đè đúng dòng cũ. */
class GrammarImporter
{
    /**
     * @param  list<string>  $levelCodes
     * @return int số điểm ngữ pháp đã ghi
     */
    public function import(string $language, array $levelCodes): int
    {
        $levels = Level::where('language', $language)->pluck('id', 'code');
        $points = array_filter(self::read($language), fn (array $point) => in_array($point['level'], $levelCodes, true));

        foreach ($points as $point) {
            GrammarPoint::updateOrCreate(
                ['language' => $language, 'title' => $point['title']],
                [
                    'level_id' => $levels[$point['level']],
                    'explanation_vi' => $point['explanationVi'],
                    'examples' => $point['examples'],
                ],
            );
        }

        return count($points);
    }

    /**
     * Trong file, phương án đầu tiên của mỗi câu hỏi là đáp án đúng; lúc sinh bài mới xáo.
     *
     * @return list<array{slug: string, level: string, title: string, explanationVi: string, examples: list<array>, questions: list<array{sentence: string, translationVi: string, options: list<string>}>}>
     */
    public static function read(string $language): array
    {
        $path = module_path('Content', "database/data/ngu-phap-{$language}.json");

        return json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    }
}
