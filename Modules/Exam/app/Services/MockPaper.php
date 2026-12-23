<?php

namespace Modules\Exam\Services;

/**
 * Đọc file đề, kiểm tra theo cấu trúc HSK hoặc TOEIC, đánh số câu. Cũng lo việc giấu đáp án khi phát đề.
 * Hình dạng file đề ghi ở README, mục Thi thử.
 */
class MockPaper
{
    private const MEDIA = ['mp3', 'm4a', 'ogg', 'wav', 'jpg', 'jpeg', 'png', 'webp'];

    /** Những trường chỉ được thấy sau khi nộp bài. */
    private const SECRET = ['answer', 'sample', 'explain'];

    /** @var list<string> */
    private array $errors = [];

    /** @var list<string> tên file âm thanh, hình ảnh mà đề dùng */
    private array $media = [];

    private function __construct(private array $raw) {}

    /**
     * @return array{content: array, errors: list<string>, media: list<string>, count: int}
     */
    public static function read(array $raw): array
    {
        $paper = new self($raw);
        [$content, $count] = $paper->build();

        return [
            'content' => $content, 'errors' => $paper->errors,
            'media' => array_values(array_unique($paper->media)), 'count' => $count,
        ];
    }

    /** Khung đề trống, đủ số câu, để người nhập điền vào. */
    public static function skeleton(string $level): array
    {
        $parts = [];
        foreach (Blueprints::parts($level) as $part) {
            $item = match ($part['kind']) {
                'hanzi' => ['prompt' => '', 'answer' => ['']],
                'sentence', 'essay', 'speech' => ['prompt' => '', 'sample' => ''],
                default => ['prompt' => '', 'options' => ['', '', '', ''], 'answer' => 'A', 'explain' => ''],
            };
            [$man, $woman] = Blueprints::isToeic($level) ? ['M-Am', 'W-Am'] : ['男', '女'];
            $group = $part['skill'] === 'listening'
                ? ['script' => [['who' => $man, 'text' => ''], ['who' => $woman, 'text' => '']], 'items' => [$item]]
                : ['items' => [$item]];
            $parts[$part['key']] = array_fill(0, $part['count'], $group);
        }

        return ['slug' => strtolower($level).'-de-1', 'level' => $level, 'title' => "Đề $level số 1", 'source' => '', 'parts' => $parts];
    }

    /** Đề phát cho người thi: bỏ đáp án; bỏ lời thoại nếu đã có file âm thanh. */
    public static function forCandidate(array $content): array
    {
        $hide = function (array $node, bool $hasAudio): array {
            $node = array_diff_key($node, array_flip(self::SECRET));

            return $hasAudio || isset($node['audio']) ? array_diff_key($node, ['script' => 1]) : $node;
        };

        foreach ($content['parts'] as &$part) {
            $whole = $part['skill'] === 'listening' && isset($content['audio']);
            foreach ($part['groups'] as &$group) {
                $groupAudio = $whole || isset($group['audio']);
                $group = $hide($group, $whole);
                $group['items'] = array_map(fn (array $item) => $hide($item, $groupAudio), $group['items']);
            }
            unset($group);
        }

        return $content;
    }

    /** @return iterable<int, array{part: array, group: array, item: array}> số câu => câu */
    public static function items(array $content): iterable
    {
        foreach ($content['parts'] as $part) {
            foreach ($part['groups'] as $group) {
                foreach ($group['items'] as $item) {
                    yield $item['no'] => ['part' => $part, 'group' => $group, 'item' => $item];
                }
            }
        }
    }

    private function build(): array
    {
        $level = $this->raw['level'] ?? '';
        if (! in_array($level, Blueprints::levels(), true)) {
            $this->errors[] = 'level phải là một trong: '.implode(', ', Blueprints::levels()).'.';

            return [[], 0];
        }
        foreach (['slug', 'title'] as $field) {
            if (! is_string($this->raw[$field] ?? null) || trim($this->raw[$field]) === '') {
                $this->errors[] = "Thiếu $field.";
            }
        }
        if (! preg_match('/^[a-z0-9-]{1,80}$/', (string) ($this->raw['slug'] ?? ''))) {
            $this->errors[] = 'slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.';
        }

        $given = is_array($this->raw['parts'] ?? null) ? $this->raw['parts'] : [];
        $blueprint = Blueprints::parts($level);
        foreach (array_diff(array_keys($given), array_column($blueprint, 'key')) as $unknown) {
            $this->errors[] = "Phần $unknown không có trong cấu trúc $level.";
        }

        $sample = (bool) ($this->raw['sample'] ?? false);
        $audio = $this->media($this->raw['audio'] ?? null, 'audio cả phần nghe');
        $no = 0;
        $parts = [];
        foreach ($blueprint as $part) {
            $groups = [];
            $before = $no;
            foreach (array_values((array) ($given[$part['key']] ?? [])) as $i => $group) {
                $groups[] = $this->group($part, (array) $group, "{$part['key']}, nhóm ".($i + 1), $audio !== null, $no);
            }
            $count = $no - $before;
            if ($sample ? $count === 0 : $count !== $part['count']) {
                $this->errors[] = "Phần {$part['key']} ({$part['label']}): có $count câu, cần {$part['count']} câu.";
            }
            $parts[] = [...array_diff_key($part, ['count' => 1]), 'groups' => $groups];
        }

        return [array_filter(['exam' => Blueprints::isToeic($level) ? 'toeic' : null, 'audio' => $audio, 'parts' => $parts]), $no];
    }

    private function group(array $part, array $group, string $where, bool $wholeAudio, int &$no): array
    {
        $out = $this->shared($group, $where);
        if (isset($group['options'])) {
            $out['options'] = $this->options($group['options'], $where);
        }
        $items = array_values((array) ($group['items'] ?? []));
        if ($items === []) {
            $this->errors[] = "$where: chưa có câu nào (items).";
        }

        $out['items'] = [];
        foreach ($items as $item) {
            $item = (array) $item;
            $no++;
            $at = "$where, câu $no";
            $row = ['no' => $no] + $this->shared($item, $at);
            foreach (['prompt', 'explain', 'sample'] as $field) {
                if (is_string($item[$field] ?? null) && trim($item[$field]) !== '') {
                    $row[$field] = trim($item[$field]);
                }
            }

            if ($part['kind'] === 'choice') {
                if (isset($item['options'])) {
                    $row['options'] = $this->options($item['options'], $at);
                }
                $options = $row['options'] ?? $out['options'] ?? [];
                // Trong file ghi chữ cái cho dễ soát với đề giấy.
                $answer = is_string($item['answer'] ?? null) ? ord(strtoupper($item['answer'])[0] ?? "\0") - 65 : -1;
                if ($options === []) {
                    $this->errors[] = "$at: thiếu options.";
                } elseif (! preg_match('/^[A-Za-z]$/', (string) ($item['answer'] ?? '')) || $answer >= count($options)) {
                    $this->errors[] = "$at: answer phải là chữ cái từ A đến ".chr(64 + count($options)).'.';
                }
                $row['answer'] = $answer;
            } else {
                if (! isset($row['prompt'])) {
                    $this->errors[] = "$at: thiếu prompt.";
                }
                if ($part['kind'] === 'hanzi') {
                    $row['answer'] = array_values(array_filter((array) ($item['answer'] ?? []), fn ($a) => is_string($a) && trim($a) !== ''));
                    if ($row['answer'] === []) {
                        $this->errors[] = "$at: thiếu answer.";
                    }
                }
            }

            $heard = $wholeAudio || isset($out['script']) || isset($out['audio']) || isset($row['script']) || isset($row['audio']);
            if ($part['skill'] === 'listening' && ! $heard) {
                $this->errors[] = "$at: câu nghe phải có script hoặc audio.";
            }
            $out['items'][] = $row;
        }

        return $out;
    }

    /** Phần có thể nằm ở nhóm hay ở từng câu: lời thoại, âm thanh, tranh, bài đọc. */
    private function shared(array $node, string $where): array
    {
        $out = [];
        foreach (['audio', 'image'] as $field) {
            if (($file = $this->media($node[$field] ?? null, "$where, $field")) !== null) {
                $out[$field] = $file;
            }
        }
        foreach (array_values((array) ($node['images'] ?? [])) as $i => $name) {
            if (($file = $this->media($name, "$where, images ".($i + 1))) !== null) {
                $out['images'][] = $file;
            }
        }
        foreach (['emoji', 'passage', 'note'] as $field) {
            if (is_string($node[$field] ?? null) && trim($node[$field]) !== '') {
                $out[$field] = trim($node[$field]);
            }
        }
        foreach ((array) ($node['script'] ?? []) as $line) {
            if (! is_string($line['text'] ?? null) || trim($line['text']) === '') {
                $this->errors[] = "$where: có dòng script trống.";

                continue;
            }
            $out['script'][] = array_filter([
                'who' => $line['who'] ?? null, 'text' => trim($line['text']),
                // Số giây im lặng sau lời này, như băng thi thật.
                'pause' => max(0, (int) ($line['pause'] ?? 0)),
            ]);
        }

        return $out;
    }

    /** @return list<array{text?: string, image?: string, emoji?: string}> */
    private function options(mixed $options, string $where): array
    {
        $out = [];
        foreach (array_values((array) $options) as $option) {
            $one = is_array($option)
                ? $this->shared(array_diff_key($option, ['script' => 1, 'audio' => 1]), $where)
                : array_filter(['text' => trim((string) $option)], fn (string $text) => $text !== '');
            if ($one === []) {
                $this->errors[] = "$where: có lựa chọn trống.";
            }
            $out[] = $one;
        }
        if (count($out) < 2 || count($out) > 10) {
            $this->errors[] = "$where: cần từ 2 đến 10 lựa chọn.";
        }

        return $out;
    }

    /** Chỉ nhận tên file trần, đuôi quen thuộc: file được chép vào thư mục công khai. */
    private function media(mixed $name, string $where): ?string
    {
        if ($name === null || $name === '') {
            return null;
        }
        if (! is_string($name) || ! preg_match('/^[\pL\pN][\pL\pN ._-]*$/u', $name)
            || ! in_array(strtolower(pathinfo($name, PATHINFO_EXTENSION)), self::MEDIA, true)) {
            $this->errors[] = "$where: tên file không hợp lệ (chỉ nhận ".implode(', ', self::MEDIA).').';

            return null;
        }

        return $this->media[] = $name;
    }
}
