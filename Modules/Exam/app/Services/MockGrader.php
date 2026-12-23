<?php

namespace Modules\Exam\Services;

/** Chấm một lượt thi thử. Bài viết máy không chấm được thì lấy điểm người thi tự chấm. */
class MockGrader
{
    private const MAX_TEXT = 3000;

    /** Bỏ những gì không phải câu trả lời hợp lệ cho đề này. */
    public static function clean(array $content, array $answers): array
    {
        $kept = [];
        foreach (MockPaper::items($content) as $no => ['part' => $part, 'group' => $group, 'item' => $item]) {
            $answer = $answers[$no] ?? null;
            if ($part['kind'] === 'choice') {
                $choice = filter_var($answer, FILTER_VALIDATE_INT);
                if ($choice !== false && $choice >= 0 && $choice < count($item['options'] ?? $group['options'])) {
                    $kept[$no] = $choice;
                }
            } elseif ($part['kind'] !== 'speech' && is_string($answer) && trim($answer) !== '') {
                $kept[$no] = mb_substr($answer, 0, self::MAX_TEXT);
            }
        }

        return $kept;
    }

    /** Những câu viết đã làm mà chưa có điểm tự chấm. Bỏ trống thì 0 điểm, khỏi chấm. */
    public static function waiting(array $content, array $answers, array $selfScores): array
    {
        $waiting = [];
        foreach (MockPaper::items($content) as $no => ['part' => $part]) {
            if (self::isSelfGraded($part) && isset($answers[$no]) && ! isset($selfScores[$no])) {
                $waiting[] = $no;
            }
        }

        return $waiting;
    }

    public static function isSelfGraded(array $part): bool
    {
        return in_array($part['kind'], ['sentence', 'essay', 'speech'], true);
    }

    /** Phần điểm đạt được của một câu, từ 0 tới 1. */
    public static function ratio(array $part, array $item, mixed $answer, ?int $selfScore): float
    {
        return match (true) {
            $answer === null => 0,
            $part['kind'] === 'choice' => $answer === $item['answer'] ? 1 : 0,
            $part['kind'] === 'hanzi' => in_array(self::plain($answer), array_map(self::plain(...), $item['answer']), true) ? 1 : 0,
            default => ($selfScore ?? 0) / 100,
        };
    }

    /**
     * @param  array<int, int|list<int>>  $selfScores  HSK: phần trăm; TOEIC: điểm từng tiêu chí
     * @return array{scores: array<string, int>, total: int, passed: ?bool}
     */
    public static function grade(array $content, array $answers, array $selfScores): array
    {
        if (($content['exam'] ?? null) === 'toeic') {
            return ToeicScorer::grade($content, $answers, $selfScores);
        }

        $earned = $possible = array_fill_keys(array_keys(HskBlueprint::SKILLS), 0.0);

        foreach ($content['parts'] as $part) {
            $count = array_sum(array_map(fn (array $g) => count($g['items']), $part['groups']));
            // Nghe và Đọc: câu nào cũng ngang nhau. Viết: chia theo điểm của phần.
            $each = isset($part['points']) ? $part['points'] / max(1, $count) : 1;
            foreach ($part['groups'] as $group) {
                foreach ($group['items'] as $item) {
                    $no = $item['no'];
                    $earned[$part['skill']] += $each * self::ratio($part, $item, $answers[$no] ?? null, $selfScores[$no] ?? null);
                    $possible[$part['skill']] += $each;
                }
            }
        }

        $scores = [];
        foreach ($earned as $skill => $points) {
            $scores[$skill] = $possible[$skill] > 0 ? (int) round($points / $possible[$skill] * HskBlueprint::SKILL_SCORE) : 0;
        }
        $total = array_sum($scores);

        return [
            'scores' => $scores,
            'total' => $total,
            'passed' => self::waiting($content, $answers, $selfScores) !== [] ? null
                : $total >= HskBlueprint::PASS_TOTAL && min($scores) >= HskBlueprint::PASS_SKILL,
        ];
    }

    /** So chữ Hán: bỏ khoảng trắng và dấu câu. */
    private static function plain(string $text): string
    {
        return preg_replace('/[\s\p{P}]+/u', '', $text);
    }
}
