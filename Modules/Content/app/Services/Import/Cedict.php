<?php

namespace Modules\Content\Services\Import;

/**
 * Tra CC-CEDICT: từ giản thể + pinyin => nghĩa tiếng Anh và chữ phồn thể.
 * File có hơn 120.000 mục nên đọc từng dòng, chỉ giữ những từ đang cần.
 */
class Cedict
{
    /** @var array<string, list<array{traditional: string, pinyin: string, senses: list<string>}>> */
    private array $entries = [];

    /** @param  iterable<string>  $lines */
    public function __construct(iterable $lines, array $terms)
    {
        $wanted = array_flip($terms);

        foreach ($lines as $line) {
            // Lọc bằng phép tách rẻ trước, chỉ dòng cần mới phải qua biểu thức chính quy.
            $simplified = explode(' ', $line, 3)[1] ?? '';
            if (! isset($wanted[$simplified])
                || ! preg_match('#^(\S+) (\S+) \[([^\]]+)\] /(.+)/\s*$#u', $line, $m)) {
                continue;
            }

            $this->entries[$m[2]][] = [
                'traditional' => $m[1],
                'pinyin' => $m[3],
                'senses' => self::senses($m[4]),
            ];
        }
    }

    /**
     * Mục khớp nhất với cách đọc trong danh sách HSK.
     * Đúng cả thanh điệu là tốt nhất; HSK ghi biến điệu (bú, yí) nên lệch thanh vẫn nhận,
     * còn lệch hẳn âm thì coi như không có.
     *
     * @return array{traditional: string, meaning: string}|null
     */
    public function find(string $term, string $reading): ?array
    {
        $best = null;
        $bestScore = -1;

        // "guò / guo": từ nhiều cách đọc, khớp cách nào cũng được, ưu tiên cách ghi trước.
        foreach (array_reverse(preg_split('#\s*/\s*#', $reading)) as $order => $one) {
            [$sound, $tones] = self::splitMarked($one);

            foreach ($this->entries[$term] ?? [] as $entry) {
                [$entrySound, $entryTones] = self::splitNumbered($entry['pinyin']);
                if ($entrySound !== $sound || $entry['senses'] === []) {
                    continue;
                }

                $isName = preg_match('/^[A-Z]/', $entry['pinyin']) === 1 && ! preg_match('/^\p{Lu}/u', $one);
                $score = ($entryTones === $tones ? 100 : 0) + ($isName ? 0 : 50)
                    + $order * 10 + min(count($entry['senses']), 9);

                if ($score > $bestScore) {
                    [$best, $bestScore] = [$entry, $score];
                }
            }
        }

        return $best === null ? null : [
            'traditional' => $best['traditional'],
            'meaning' => mb_strimwidth(implode('; ', array_slice($best['senses'], 0, 3)), 0, 250, '…'),
        ];
    }

    /** Bỏ lượng từ, họ người, biến thể chữ: không phải nghĩa để học. */
    private static function senses(string $raw): array
    {
        return array_values(array_filter(
            // "father; dad (CL:位[wei4])": phần lượng từ trong ngoặc không giúp hiểu nghĩa.
            array_map(fn (string $s) => trim(preg_replace('/\s*\(CL:[^)]*\)/', '', $s)), explode('/', $raw)),
            fn (string $s) => $s !== '' && ! preg_match('/^(CL:|surname [A-Z]|(old |unofficial )?variant of |see |also pr\. |Taiwan pr\. )/', $s),
        ));
    }

    /** "nǐ hǎo" => ["nihao", "33"]. Âm không dấu là thanh nhẹ, không ghi số. */
    private static function splitMarked(string $pinyin): array
    {
        $marks = ["\u{0304}" => '1', "\u{0301}" => '2', "\u{030C}" => '3', "\u{0300}" => '4'];
        $sound = '';
        $tones = '';

        foreach (mb_str_split(\Normalizer::normalize(mb_strtolower($pinyin), \Normalizer::FORM_D)) as $char) {
            if (isset($marks[$char])) {
                $tones .= $marks[$char];
            } elseif ($char === "\u{0308}") {
                $sound = substr($sound, 0, -1).'v';
            } elseif (preg_match('/[a-z]/', $char)) {
                $sound .= $char;
            }
        }

        return [$sound, $tones];
    }

    /** "ni3 hao3" => ["nihao", "33"]; "wan2 r5" => ["wanr", "2"]. */
    private static function splitNumbered(string $pinyin): array
    {
        $pinyin = str_replace('u:', 'v', strtolower($pinyin));

        return [preg_replace('/[^a-z]/', '', $pinyin), preg_replace('/[^1-4]/', '', $pinyin)];
    }
}
