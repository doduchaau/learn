<?php

namespace Modules\Exam\Services;

/**
 * Tính điểm TOEIC: Nghe, Đọc mỗi phần 5–495; Nói, Viết mỗi phần 0–200.
 *
 * ETS lập bảng quy đổi riêng cho từng đề và không công bố bảng nào, nên điểm ở đây là ước lượng:
 *  - Nghe, Đọc: bảng tham khảo lưu hành rộng rãi (đối chiếu tại passtoeic.net, ghi nguồn Wellington Institute of English).
 *    Biên ±25 là sai số chuẩn ETS nêu trong Score User Guide.
 *  - Nói, Viết: ETS nói tổng điểm chấm được quy ra thang 0–200 nhưng không nói cách quy; ở đây chia đều theo tỷ lệ, làm tròn 10.
 */
class ToeicScorer
{
    public const MARGIN = 25;

    /** Số câu đúng (chỉ số 0–100) => điểm Nghe. */
    private const LISTENING = [
        5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 10, 15,
        20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 85, 90, 95, 100, 105, 115, 125, 135, 140,
        150, 160, 170, 175, 180, 190, 200, 205, 215, 220, 225, 230, 235, 245, 255, 260, 265, 275, 285, 290,
        295, 300, 310, 320, 325, 330, 335, 340, 345, 350, 355, 360, 365, 370, 375, 385, 395, 400, 405, 415,
        420, 425, 430, 435, 440, 445, 455, 460, 465, 475, 480, 485, 490, 495, 495, 495, 495, 495, 495, 495, 495,
    ];

    /** Số câu đúng (chỉ số 0–100) => điểm Đọc. */
    private const READING = [
        5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5,
        5, 5, 10, 15, 20, 25, 30, 35, 40, 45, 55, 60, 65, 70, 75, 80, 85, 90, 95, 105,
        115, 120, 125, 130, 135, 140, 145, 155, 160, 170, 175, 185, 195, 205, 210, 215, 220, 230, 240, 245,
        250, 255, 260, 270, 275, 280, 285, 290, 295, 295, 300, 310, 315, 320, 325, 330, 335, 340, 345, 355,
        360, 370, 375, 385, 390, 395, 405, 415, 420, 425, 435, 440, 450, 455, 460, 470, 475, 485, 485, 490, 495,
    ];

    /** Điểm tối thiểu từng bậc CEFR, theo bảng đối chiếu của ETS cho bài Nghe – Đọc. */
    private const CEFR = [
        'listening' => ['C1' => 490, 'B2' => 400, 'B1' => 275, 'A2' => 110, 'A1' => 60],
        'reading' => ['C1' => 455, 'B2' => 385, 'B1' => 275, 'A2' => 115, 'A1' => 60],
    ];

    /** Các khoảng điểm ETS dùng để mô tả năng lực Nói (8 bậc) và Viết (9 bậc): điểm thấp nhất của mỗi bậc. */
    private const PROFICIENCY = [
        'speaking' => [0, 40, 60, 80, 110, 130, 160, 190],
        'writing' => [0, 40, 50, 70, 90, 110, 140, 170, 200],
    ];

    /**
     * Quy số câu đúng ra điểm. Đề rút gọn không đủ 100 câu thì tính theo tỷ lệ.
     */
    public static function scaled(string $skill, int $correct, int $count): int
    {
        $raw = $count > 0 ? (int) round($correct / $count * 100) : 0;

        return ($skill === 'listening' ? self::LISTENING : self::READING)[max(0, min(100, $raw))];
    }

    /**
     * @param  array<int, mixed>  $answers
     * @param  array<int, list<int>>  $ratings  số câu => điểm từng tiêu chí
     * @return array{scores: array<string, int>, total: int, passed: null}
     */
    public static function grade(array $content, array $answers, array $ratings): array
    {
        $scores = [];
        foreach (self::raw($content, $answers, $ratings) as $skill => ['earned' => $earned, 'possible' => $possible]) {
            $scores[$skill] = in_array($skill, ['listening', 'reading'], true)
                ? self::scaled($skill, $earned, $possible)
                : ($possible > 0 ? (int) round($earned / $possible * 20) * 10 : 0);
        }

        // TOEIC không có đỗ hay trượt.
        return ['scores' => $scores, 'total' => array_sum($scores), 'passed' => null];
    }

    /**
     * Điểm thô: số câu đúng (Nghe, Đọc) hoặc tổng điểm chấm (Nói, Viết).
     *
     * @return array<string, array{earned: int, possible: int}>
     */
    public static function raw(array $content, array $answers, array $ratings): array
    {
        $raw = [];
        foreach (MockPaper::items($content) as $no => ['part' => $part, 'item' => $item]) {
            $row = $raw[$part['skill']] ?? ['earned' => 0, 'possible' => 0];
            if ($part['kind'] === 'choice') {
                $row['earned'] += ($answers[$no] ?? null) === $item['answer'] ? 1 : 0;
                $row['possible']++;
            } else {
                $row['earned'] += isset($answers[$no]) ? array_sum((array) ($ratings[$no] ?? [])) : 0;
                $row['possible'] += $part['scale'] * self::criteria($part);
            }
            $raw[$part['skill']] = $row;
        }

        return $raw;
    }

    /** Số điểm phải cho một câu: câu đọc to chấm hai lần, các câu khác một lần. */
    public static function criteria(array $part): int
    {
        return max(1, count($part['criteria'] ?? []));
    }

    /**
     * Phần giải thích đi kèm điểm ở trang kết quả.
     *
     * @return array<string, array{earned: int, possible: int, max: int, low: ?int, high: ?int, level: string}>
     */
    public static function summary(array $content, array $answers, array $ratings): array
    {
        $scores = self::grade($content, $answers, $ratings)['scores'];
        $out = [];
        foreach (self::raw($content, $answers, $ratings) as $skill => $raw) {
            $machine = isset(self::CEFR[$skill]);
            $out[$skill] = $raw + [
                'max' => $machine ? 495 : 200,
                'low' => $machine ? max(5, $scores[$skill] - self::MARGIN) : null,
                'high' => $machine ? min(495, $scores[$skill] + self::MARGIN) : null,
                'level' => $machine ? self::cefr($skill, $scores[$skill]) : self::proficiency($skill, $scores[$skill]),
            ];
        }

        return $out;
    }

    private static function cefr(string $skill, int $score): string
    {
        foreach (self::CEFR[$skill] as $level => $minimum) {
            if ($score >= $minimum) {
                return "CEFR $level";
            }
        }

        return 'Dưới CEFR A1';
    }

    private static function proficiency(string $skill, int $score): string
    {
        $floors = self::PROFICIENCY[$skill];
        $level = count(array_filter($floors, fn (int $floor) => $score >= $floor));

        return "Bậc $level/".count($floors);
    }
}
