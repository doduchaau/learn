<?php

namespace Modules\Content\Database\Seeders;

use Illuminate\Database\Seeder;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\GrammarPoint;
use Modules\Content\Models\Level;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;
use Modules\Content\Services\StagePlanner;

/**
 * Nạp bộ nội dung khởi đầu (HSK 1–2, A1–A2) từ data/seed.json.
 * File JSON là bản xuất của dữ liệu mẫu đã dùng lúc dựng giao diện;
 * nhập dữ liệu thật về sau thì viết lệnh nhập riêng, không sửa seeder này.
 */
class ContentDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $data = SeedData::read();

        $levelIds = [];
        foreach ($data['levels'] as $row) {
            $level = Level::updateOrCreate(
                ['language' => $row['language'], 'code' => $row['code']],
                [
                    'label' => $row['label'],
                    'order' => $row['order'],
                    'vocab_total' => $row['vocabTotal'],
                    'char_total' => $row['charTotal'] ?? null,
                ],
            );
            $levelIds[$row['id']] = $level->id;
        }

        $wordIds = [];
        foreach ($data['words'] as $row) {
            $word = Word::updateOrCreate(
                ['language' => $row['language'], 'term' => $row['term']],
                [
                    'level_id' => $levelIds[$row['levelId']],
                    'reading' => $row['reading'],
                    'meaning_vi' => $row['meaningVi'],
                    'meaning_en' => $row['meaningEn'] ?? null,
                    'topic' => $row['topic'] ?? null,
                    'extra' => $row['extra'] ?? null,
                    'source' => $row['source'] ?? null,
                    'reviewed_at' => $row['reviewedAt'] ?? null,
                ],
            );
            $wordIds[$row['id']] = $word->id;
        }
        StagePlanner::assign('zh');
        StagePlanner::assign('en');

        foreach ($data['sentences'] as $row) {
            Sentence::updateOrCreate(
                ['language' => $row['language'], 'text' => $row['text']],
                [
                    'level_id' => $levelIds[$row['levelId']],
                    'reading' => $row['reading'] ?? null,
                    'translation_vi' => $row['translationVi'],
                    'word_id' => isset($row['wordId']) ? ($wordIds[$row['wordId']] ?? null) : null,
                    'source' => $row['source'] ?? null,
                ],
            );
        }

        foreach ($data['grammarPoints'] as $row) {
            GrammarPoint::updateOrCreate(
                ['language' => $row['language'], 'title' => $row['title']],
                [
                    'level_id' => $levelIds[$row['levelId']],
                    'explanation_vi' => $row['explanationVi'],
                    'examples' => $row['examples'],
                ],
            );
        }

        foreach ($data['exercises'] as $row) {
            $payload = $row['payload'];
            $type = $payload['type'];
            unset($payload['type']);

            Exercise::updateOrCreate(
                ['language' => $row['language'], 'type' => $type, 'payload' => $payload],
                ['level_id' => $levelIds[$row['levelId']]],
            );
        }
    }
}
