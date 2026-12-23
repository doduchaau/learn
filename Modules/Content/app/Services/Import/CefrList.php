<?php

namespace Modules\Content\Services\Import;

/**
 * Danh sách từ CEFR-J (A1–B2) và Octanove (C1–C2): cùng một dạng CSV.
 * Một từ có thể nằm ở nhiều dòng (mỗi từ loại một dòng, mỗi dòng một cấp);
 * ở đây gộp lại thành một mục, lấy cấp thấp nhất.
 */
class CefrList
{
    private const LEVELS = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    private const POS = [
        'noun' => 'danh từ', 'verb' => 'động từ', 'adjective' => 'tính từ', 'adverb' => 'trạng từ',
        'pronoun' => 'đại từ', 'preposition' => 'giới từ', 'determiner' => 'từ hạn định',
        'number' => 'số từ', 'conjunction' => 'liên từ', 'interjection' => 'thán từ',
        'modal auxiliary' => 'trợ động từ', 'be-verb' => 'động từ', 'do-verb' => 'động từ',
        'have-verb' => 'động từ', 'infinitive-to' => 'giới từ',
    ];

    private const TOPICS = [
        'Free time, entertainment' => 'Giải trí', 'Personal identification' => 'Bản thân',
        'House and home, environment' => 'Nhà cửa', 'Shopping' => 'Mua sắm',
        'Food and drink' => 'Ăn uống', 'Travel' => 'Du lịch',
        'Relations with other people' => 'Giao tiếp', 'Education' => 'Học hành',
        'Health and body care' => 'Sức khoẻ', 'Services' => 'Dịch vụ', 'Language' => 'Ngôn ngữ',
        'Places' => 'Địa điểm', 'Weather' => 'Thời tiết', 'Daily life' => 'Đời sống',
    ];

    /** @var array<string, array{term: string, level: string, pos: list<string>, topic: ?string, variants: list<string>}> */
    private array $entries = [];

    /** @param  iterable<string>  $lines */
    public function add(iterable $lines): void
    {
        $header = null;

        foreach ($lines as $line) {
            $row = str_getcsv(rtrim($line, "\r\n"), ',', '"', '');
            if ($header === null) {
                $header = array_flip(array_map(fn ($name) => ltrim((string) $name, "\u{FEFF}"), $row));

                continue;
            }

            $level = $row[$header['CEFR']] ?? '';
            $headword = trim($row[$header['headword']] ?? '');
            // 'm, 're, 's là đuôi rút gọn, không học thành thẻ được.
            if (! isset(self::LEVELS[$level]) || $headword === '' || $headword[0] === "'") {
                continue;
            }

            // "color/colour": từ đầu làm mục chính. Riêng "short/shorts" là cái quần.
            $variants = $headword === 'short/shorts' ? ['shorts'] : explode('/', $headword);
            $term = array_shift($variants);
            $topic = self::TOPICS[$row[$header['Threshold'] ?? -1] ?? ''] ?? null;
            $pos = self::POS[$row[$header['pos']]] ?? null;

            // MySQL so chữ không phân biệt hoa thường, nên may/May, it/IT gộp làm một.
            $entry = &$this->entries[mb_strtolower($term)];
            $entry ??= ['term' => $term, 'level' => $level, 'pos' => [], 'topic' => null, 'variants' => []];

            if ($term === mb_strtolower($term)) {
                $entry['term'] = $term;
            }
            if (self::LEVELS[$level] < self::LEVELS[$entry['level']]) {
                $entry['level'] = $level;
            }
            if ($pos !== null && ! in_array($pos, $entry['pos'], true)) {
                $entry['pos'][] = $pos;
            }
            $entry['topic'] ??= $topic;
            $entry['variants'] = array_values(array_unique([...$entry['variants'], ...$variants]));
            unset($entry);
        }
    }

    /** @param  list<string>  $levels */
    public function forLevels(array $levels): array
    {
        return array_values(array_filter($this->entries, fn (array $e) => in_array($e['level'], $levels, true)));
    }

    /** Số từ cộng dồn tới hết từng cấp, chỉ gồm những cấp có trong nguồn. */
    public function cumulativeTotals(): array
    {
        $counts = array_count_values(array_column($this->entries, 'level'));
        $totals = [];
        $sum = 0;

        foreach (array_keys(self::LEVELS) as $level) {
            if (isset($counts[$level])) {
                $totals[$level] = $sum += $counts[$level];
            }
        }

        return $totals;
    }
}
