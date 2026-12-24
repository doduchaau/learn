<?php

namespace Modules\Exam\Services;

/**
 * Đọc file lời giải TOEIC. Mỗi file gồm nhiều khối:
 *
 *     đề: ets-2026-01
 *     # 101 B | Giới từ + which
 *     dịch: …            nghĩa cả câu (câu nghe, câu đọc: nghĩa câu hỏi và đáp án)
 *     cấu trúc: …        công thức ngữ pháp, không bắt buộc
 *     vì: …              vì sao đáp án này đúng
 *     A: …               vì sao phương án A sai; hoặc gộp cả ba vào một dòng "sai: …"
 *     từ: attendee (n) = người tham dự; lecture (n) = bài giảng
 *     đoạn: …            tóm tắt hoặc dịch bài nghe, bài đọc; chỉ cần ở câu đầu của nhóm
 *
 * Chữ cái ở đầu khối phải khớp đáp án của đề, để không giải nhầm câu.
 */
class LessonFile
{
    private const FIELDS = [
        'dịch' => 'translation', 'cấu trúc' => 'structure', 'vì' => 'why', 'sai' => 'others', 'đoạn' => 'passage',
    ];

    /** @return array{lessons: array<string, array<int, array>>, errors: list<string>} slug => số câu => lời giải */
    public static function parse(string $text): array
    {
        $lessons = [];
        $errors = [];
        $slug = $no = null;

        // BOM chỉ bỏ ở đầu file: cho vào trim() thì mất byte cuối của những chữ như "ế".
        foreach (preg_split('/\R/u', preg_replace('/^\x{FEFF}/u', '', $text)) as $i => $line) {
            $line = trim($line);
            $at = 'dòng '.($i + 1);
            if ($line === '') {
                continue;
            }
            if (preg_match('/^đề:\s*(\S+)$/u', $line, $m)) {
                [$slug, $no] = [$m[1], null];
            } elseif (preg_match('/^#\s*(\d+)\s+([A-D])\s*\|\s*(.+)$/u', $line, $m)) {
                $no = (int) $m[1];
                if ($slug === null) {
                    $errors[] = "$at: chưa có dòng \"đề:\".";
                } elseif (isset($lessons[$slug][$no])) {
                    $errors[] = "$at: câu $no của $slug bị lặp.";
                }
                $lessons[$slug][$no] = ['answer' => ord($m[2]) - 65, 'topic' => $m[3], 'wrong' => [], 'vocab' => []];
            } elseif ($no === null || ! preg_match('/^([^:]+):\s*(.+)$/u', $line, $m)) {
                $errors[] = "$at: không hiểu \"".mb_substr($line, 0, 60).'".';
            } elseif (isset(self::FIELDS[$m[1]])) {
                $lessons[$slug][$no][self::FIELDS[$m[1]]] = $m[2];
            } elseif (preg_match('/^[A-D]$/', $m[1])) {
                $lessons[$slug][$no]['wrong'][ord($m[1]) - 65] = $m[2];
            } elseif ($m[1] === 'từ') {
                foreach (array_filter(array_map(trim(...), explode(';', $m[2]))) as $entry) {
                    [$word, $meaning] = array_map(trim(...), explode('=', $entry, 2)) + [1 => ''];
                    if ($word === '' || $meaning === '') {
                        $errors[] = "$at: từ vựng phải có dạng \"từ = nghĩa\": $entry.";
                    }
                    $lessons[$slug][$no]['vocab'][] = ['word' => $word, 'meaning' => $meaning];
                }
            } else {
                $errors[] = "$at: không có mục \"{$m[1]}\".";
            }
        }

        return ['lessons' => $lessons, 'errors' => $errors];
    }

    /**
     * So lời giải của một đề với chính đề đó.
     *
     * @param  array<int, array>  $lessons
     * @return list<string>
     */
    public static function check(array $lessons, array $content): array
    {
        $items = [];
        foreach (MockPaper::items($content) as $no => ['item' => $item]) {
            $items[$no] = $item;
        }

        $errors = [];
        foreach ($lessons as $no => $lesson) {
            if (! isset($items[$no])) {
                $errors[] = "câu $no không có trong đề.";

                continue;
            }
            if ($lesson['answer'] !== $items[$no]['answer']) {
                $errors[] = "câu $no: giải theo đáp án ".chr(65 + $lesson['answer']).', đề ghi '.chr(65 + $items[$no]['answer']).'.';
            }
            foreach (['translation' => 'dịch', 'why' => 'vì'] as $field => $name) {
                if (! isset($lesson[$field])) {
                    $errors[] = "câu $no: thiếu \"$name\".";
                }
            }
            $expected = array_diff(array_keys($items[$no]['options']), [$items[$no]['answer']]);
            $given = array_keys($lesson['wrong']);
            sort($given);
            if (! isset($lesson['others']) && $given !== array_values($expected)) {
                $errors[] = "câu $no: phải nói vì sao từng phương án còn lại sai.";
            }
        }

        return $errors;
    }
}
