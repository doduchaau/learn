<?php

namespace Modules\Exam\Services;

/**
 * Ma trận đề HSK 3.0 cấp 3–6 (tài liệu người dùng đưa, ảnh ở tests/evd).
 * Cấu trúc kỳ thi có đổi thì chỉ sửa ở đây: trang Thi thử, bộ kiểm tra file đề và cách chấm đều đọc từ đây.
 *
 * `kind`: choice = chọn đáp án; hanzi = gõ chữ Hán, máy chấm; sentence, essay = viết, tự chấm.
 * `points`: điểm của phần trong 100 điểm kỹ năng Viết. Tài liệu không cho cách chia nên đây là quy ước của web.
 */
class HskBlueprint
{
    public const SKILLS = ['listening' => 'Nghe hiểu', 'reading' => 'Đọc hiểu', 'writing' => 'Viết'];

    public const SKILL_SCORE = 100;

    public const PASS_TOTAL = 180;

    public const PASS_SKILL = 60;

    private const LEVELS = [
        'HSK3' => ['duration' => 80, 'parts' => [
            ['L1', 'listening', 'Nghe hội thoại, nối hình', 'choice', 10],
            ['L2', 'listening', 'Nghe hội thoại, chọn đáp án đúng', 'choice', 10],
            ['L3', 'listening', 'Nghe hiểu', 'choice', 10],
            ['R1', 'reading', 'Chọn câu phù hợp', 'choice', 10],
            ['R2', 'reading', 'Chọn từ điền vào chỗ trống', 'choice', 10],
            ['R3', 'reading', 'Đọc hiểu', 'choice', 10],
            ['W1', 'writing', 'Viết chữ Hán', 'hanzi', 5, 40],
            ['W2', 'writing', 'Đặt câu với từ trong hình', 'sentence', 5, 60],
        ]],
        'HSK4' => ['duration' => 95, 'parts' => [
            ['L1', 'listening', 'Nghe đoạn hội thoại', 'choice', 14],
            ['L2', 'listening', 'Nghe đoạn văn, chọn câu đúng (câu đơn)', 'choice', 5],
            ['L3', 'listening', 'Nghe đoạn văn, chọn câu đúng (câu ghép)', 'choice', 16],
            ['R1', 'reading', 'Chọn từ điền vào chỗ trống', 'choice', 10],
            ['R2', 'reading', 'Đọc đoạn văn, chọn câu trả lời đúng', 'choice', 15],
            ['R3', 'reading', 'Hoàn thành đoạn văn', 'choice', 10],
            ['W1', 'writing', 'Đặt câu với từ trong hình', 'sentence', 5, 50],
            ['W2', 'writing', 'Viết một bài ngắn (hơn 80 chữ)', 'essay', 1, 50, 80],
        ]],
        'HSK5' => ['duration' => 80, 'parts' => [
            ['L1', 'listening', 'Nghe hội thoại hai lượt nói', 'choice', 10],
            ['L2', 'listening', 'Nghe đoạn hội thoại', 'choice', 11],
            ['L3', 'listening', 'Nghe hiểu', 'choice', 16],
            ['R1', 'reading', 'Điền từ vào chỗ trống (đoạn văn)', 'choice', 10],
            ['R2', 'reading', 'Sắp xếp đoạn văn', 'choice', 10],
            ['R3', 'reading', 'Đọc hiểu bài văn', 'choice', 16],
            ['W1', 'writing', 'Viết theo tranh hoặc tài liệu (100 chữ)', 'essay', 1, 40, 100],
            ['W2', 'writing', 'Bài viết theo chủ đề (200 chữ)', 'essay', 1, 60, 200],
        ]],
        'HSK6' => ['duration' => 130, 'parts' => [
            ['L1', 'listening', 'Nghe hiểu đoạn văn', 'choice', 8],
            ['L2', 'listening', 'Nghe hiểu bài văn', 'choice', 20],
            ['L3', 'listening', 'Phỏng vấn', 'choice', 12],
            ['R1', 'reading', 'Chọn từ điền vào chỗ trống', 'choice', 12],
            ['R2', 'reading', 'Chọn câu điền vào chỗ trống', 'choice', 10],
            ['R3', 'reading', 'Đọc hiểu', 'choice', 20],
            ['W1', 'writing', 'Viết theo tranh hoặc tư liệu (100 chữ)', 'essay', 1, 40, 100],
            ['W2', 'writing', 'Bài văn nghị luận (200 chữ)', 'essay', 1, 60, 200],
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

    /** @return list<array{key: string, skill: string, label: string, kind: string, count: int, points: ?int, minChars: ?int}> */
    public static function parts(string $level): array
    {
        return array_map(fn (array $p) => [
            'key' => $p[0], 'skill' => $p[1], 'label' => $p[2], 'kind' => $p[3], 'count' => $p[4],
            'points' => $p[5] ?? null, 'minChars' => $p[6] ?? null,
        ], self::LEVELS[$level]['parts']);
    }

    /** Hình dạng cho React. */
    public static function payload(string $level): array
    {
        $parts = self::parts($level);

        return [
            'level' => $level,
            'durationMin' => self::duration($level),
            'questionCount' => array_sum(array_column($parts, 'count')),
            'skills' => array_map(fn (string $skill, string $label) => [
                'key' => $skill,
                'label' => $label,
                'parts' => array_values(array_map(
                    fn (array $p) => ['key' => $p['key'], 'label' => $p['label'], 'count' => $p['count']],
                    array_filter($parts, fn (array $p) => $p['skill'] === $skill),
                )),
            ], array_keys(self::SKILLS), self::SKILLS),
        ];
    }
}
