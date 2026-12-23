<?php

namespace Modules\Exam\Services;

/**
 * Cấu trúc bài thi TOEIC theo sổ tay thí sinh của ETS (Listening & Reading; Speaking & Writing, bản 2025).
 * Bốn kỹ năng nằm ở hai bài thi riêng, giống ngoài đời.
 *
 * `kind`: choice = chọn đáp án; speech = nói, có ghi âm; sentence, essay = viết. Nói và viết do người thi tự chấm.
 * `scale`: điểm cao nhất của một tiêu chí. `prep`, `respond`, `study`, `limit`: số giây.
 */
class ToeicBlueprint
{
    public const LISTENING_READING = 'TOEIC-LR';

    public const SPEAKING_WRITING = 'TOEIC-SW';

    public const SKILLS = ['listening' => 'Nghe', 'reading' => 'Đọc', 'speaking' => 'Nói', 'writing' => 'Viết'];

    /** Phút cộng thêm cho khâu chuẩn bị (thử loa, thử micro), không tính vào giờ làm bài. */
    public const LEEWAY = 10;

    private const LEVELS = [
        self::LISTENING_READING => ['duration' => 120, 'parts' => [
            ['key' => 'L1', 'skill' => 'listening', 'label' => 'Part 1 · Mô tả tranh', 'kind' => 'choice', 'count' => 6],
            ['key' => 'L2', 'skill' => 'listening', 'label' => 'Part 2 · Hỏi và đáp', 'kind' => 'choice', 'count' => 25],
            ['key' => 'L3', 'skill' => 'listening', 'label' => 'Part 3 · Đoạn hội thoại', 'kind' => 'choice', 'count' => 39],
            ['key' => 'L4', 'skill' => 'listening', 'label' => 'Part 4 · Bài nói ngắn', 'kind' => 'choice', 'count' => 30],
            ['key' => 'R5', 'skill' => 'reading', 'label' => 'Part 5 · Hoàn thành câu', 'kind' => 'choice', 'count' => 30],
            ['key' => 'R6', 'skill' => 'reading', 'label' => 'Part 6 · Hoàn thành đoạn văn', 'kind' => 'choice', 'count' => 16],
            ['key' => 'R7', 'skill' => 'reading', 'label' => 'Part 7 · Đọc hiểu', 'kind' => 'choice', 'count' => 54],
        ]],
        self::SPEAKING_WRITING => ['duration' => 80, 'parts' => [
            ['key' => 'S1', 'skill' => 'speaking', 'label' => 'Câu 1–2 · Đọc to đoạn văn', 'kind' => 'speech', 'count' => 2,
                'scale' => 3, 'criteria' => ['Phát âm', 'Ngữ điệu và trọng âm'], 'prep' => 45, 'respond' => [45, 45]],
            ['key' => 'S2', 'skill' => 'speaking', 'label' => 'Câu 3–4 · Mô tả tranh', 'kind' => 'speech', 'count' => 2,
                'scale' => 3, 'prep' => 45, 'respond' => [30, 30]],
            ['key' => 'S3', 'skill' => 'speaking', 'label' => 'Câu 5–7 · Trả lời câu hỏi', 'kind' => 'speech', 'count' => 3,
                'scale' => 3, 'prep' => 3, 'respond' => [15, 15, 30]],
            ['key' => 'S4', 'skill' => 'speaking', 'label' => 'Câu 8–10 · Trả lời theo thông tin cho sẵn', 'kind' => 'speech', 'count' => 3,
                'scale' => 3, 'study' => 45, 'prep' => 3, 'respond' => [15, 15, 30]],
            ['key' => 'S5', 'skill' => 'speaking', 'label' => 'Câu 11 · Nêu ý kiến', 'kind' => 'speech', 'count' => 1,
                'scale' => 5, 'prep' => 45, 'respond' => [60]],
            ['key' => 'W1', 'skill' => 'writing', 'label' => 'Câu 1–5 · Viết câu theo tranh', 'kind' => 'sentence', 'count' => 5,
                'scale' => 3, 'limit' => 480],
            ['key' => 'W2', 'skill' => 'writing', 'label' => 'Câu 6–7 · Trả lời thư', 'kind' => 'essay', 'count' => 2,
                'scale' => 4, 'limit' => 600],
            ['key' => 'W3', 'skill' => 'writing', 'label' => 'Câu 8 · Bài luận nêu ý kiến', 'kind' => 'essay', 'count' => 1,
                'scale' => 5, 'limit' => 1800, 'minWords' => 300],
        ]],
    ];

    /** @return list<string> */
    public static function levels(): array
    {
        return array_keys(self::LEVELS);
    }

    public static function duration(string $level): int
    {
        return self::LEVELS[$level]['duration'];
    }

    /** @return list<array<string, mixed>> */
    public static function parts(string $level): array
    {
        return array_map(fn (array $part) => $part + ['points' => null, 'minChars' => null], self::LEVELS[$level]['parts']);
    }

    /** Hình dạng cho React, giống HskBlueprint::payload. */
    public static function payload(string $level): array
    {
        $parts = self::parts($level);
        $skills = array_values(array_unique(array_column($parts, 'skill')));

        return [
            'level' => $level,
            'durationMin' => self::duration($level),
            'questionCount' => array_sum(array_column($parts, 'count')),
            'skills' => array_map(fn (string $skill) => [
                'key' => $skill,
                'label' => self::SKILLS[$skill],
                'parts' => array_values(array_map(
                    fn (array $p) => ['key' => $p['key'], 'label' => $p['label'], 'count' => $p['count']],
                    array_filter($parts, fn (array $p) => $p['skill'] === $skill),
                )),
            ], $skills),
        ];
    }

    public static function has(string $level): bool
    {
        return isset(self::LEVELS[$level]);
    }
}
