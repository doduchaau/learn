<?php

namespace Modules\Practice\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;
use Modules\Content\Services\Import\GrammarImporter;

/**
 * Sinh bài tập từ bảng `words` và `sentences`.
 * Kết quả cố định: cùng dữ liệu thì ra cùng đề, cùng vị trí đáp án. Mỗi bài có một `key`
 * nên sinh lại là ghi đè, không nhân đôi.
 */
class ExerciseBuilder
{
    private const OPTIONS = 4;

    private const PAIRS = 5;

    /** Ít cụm hơn thì sắp xếp quá dễ. */
    private const MIN_CHUNKS = 4;

    /** @var Collection<int, Word> mọi từ của ngôn ngữ, đã xáo cố định */
    private Collection $words;

    // Tính sẵn vì mỗi từ bị đem so hàng trăm lần; đọc qua model thì lần nào cũng giải mã JSON.

    /** @var array<int, string> id từ => từ loại chính */
    private array $pos = [];

    /** @var array<int, list<string>> id từ => các nét nghĩa */
    private array $senses = [];

    /** @var array<int, list<Word>> id cấp => từ của cấp đó */
    private array $byLevel = [];

    /**
     * Lượng từ có đáp án rõ ràng, chia nhóm theo hình dáng hay công dụng: trong một nhóm
     * nhiều khi dùng lẫn được (一座楼, 一栋楼) nên không bao giờ đem chung một đề.
     */
    private const CLASSIFIER_GROUPS = [
        ['本', '册', '部', '套'], ['张', '幅', '片', '面', '块'], ['条', '根', '支', '枝', '道', '串'],
        ['件', '身'], ['辆', '台', '架', '艘', '列'], ['座', '栋', '家', '所', '间', '幢'],
        ['杯', '瓶', '碗', '壶', '盘', '盆', '罐'], ['棵', '株', '朵', '束'], ['首', '篇', '句', '段'],
        ['位', '名', '口'], ['双', '副', '对'], ['场', '次', '顿', '阵'], ['封', '份'], ['把'], ['匹', '头', '只'], ['滴', '颗', '粒'],
    ];

    /** @param  int|null  $levelId  chỉ nạp từ của một cấp, đủ dùng cho `refreshWord` */
    public function __construct(private string $language, ?int $levelId = null)
    {
        $this->words = Word::language($language)
            ->when($levelId, fn ($query) => $query->where('level_id', $levelId))->get()
            ->sortBy(fn (Word $word) => crc32($word->term))
            ->keyBy('id');

        foreach ($this->words as $word) {
            $this->pos[$word->id] = explode(', ', $word->extra['pos'] ?? '')[0];
            $this->senses[$word->id] = self::sensesOf($word->meaning_vi);
        }
        $this->byLevel = $this->words->groupBy('level_id')->map(fn (Collection $list) => $list->values()->all())->all();
    }

    /** Sinh lại toàn bộ. Trả về số bài. */
    public function buildAll(): int
    {
        $rows = $this->words->flatMap(fn (Word $word) => $this->fromWord($word))->values()
            ->concat($this->allMatching())
            ->concat($this->readings())
            ->concat($this->grammar());

        $sentences = Sentence::language($this->language)->whereNotNull('chunks')->orderBy('id')->get();
        foreach ($sentences as $sentence) {
            $rows = $rows->concat($this->fromSentence($sentence));
        }
        $rows = $rows->concat($this->listening($sentences));

        $this->save($rows);

        return $rows->count();
    }

    /** Nghĩa của một từ vừa đổi: sửa những bài đang dùng nghĩa đó. */
    public function refreshWord(Word $word): void
    {
        $rows = collect($this->fromWord($word));

        $groups = Exercise::language($this->language)->where('type', 'matching')->whereNotNull('key')
            ->where('payload', 'like', '%"w'.$word->id.'"%')->get();

        foreach ($groups as $group) {
            $members = collect($group->payload['left'])
                ->map(fn (array $side) => $this->words->get((int) substr($side['id'], 1)))->filter();
            $rows->push($this->matching($members));
        }

        $this->save($rows);
    }

    private function save(Collection $rows): void
    {
        $now = now();
        $rows = $rows->map(fn (array $row) => [
            ...$row,
            'language' => $this->language,
            'payload' => json_encode($row['payload'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::transaction(function () use ($rows) {
            foreach ($rows->chunk(100) as $chunk) {
                Exercise::upsert($chunk->values()->all(), ['key'], ['level_id', 'word_id', 'payload', 'updated_at']);
            }
        });
    }

    /** @return list<array> mọi bài chỉ cần một từ là ra được */
    private function fromWord(Word $word): array
    {
        return array_values(array_filter([
            $this->multipleChoice($word),
            $this->reverseChoice($word),
            $this->readingChoice($word),
            $this->classifier($word),
        ]));
    }

    private function multipleChoice(Word $word): ?array
    {
        $wrong = $this->distractors($word);
        if ($wrong === null) {
            return null;
        }
        [$options, $answer] = self::placeAnswer($word->meaning_vi, $wrong->pluck('meaning_vi')->all(), $word->term);

        return [
            'key' => "mc:{$word->id}",
            'type' => 'multiple_choice',
            'level_id' => $word->level_id,
            'word_id' => $word->id,
            'payload' => [
                'prompt' => $word->term,
                'promptReading' => $word->reading,
                'options' => $options,
                'answerIndex' => $answer,
            ],
        ];
    }

    /** Cho nghĩa, chọn từ: khó hơn nhìn từ đoán nghĩa. */
    private function reverseChoice(Word $word): ?array
    {
        // "cocktail" nghĩa là "cocktail": đề đã chứa sẵn đáp án.
        if (str_contains(mb_strtolower($word->meaning_vi), mb_strtolower($word->term))) {
            return null;
        }

        $wrong = $this->distractors($word);
        if ($wrong === null) {
            return null;
        }
        [$options, $answer] = self::placeAnswer($word->term, $wrong->pluck('term')->all(), "{$word->term}:rev");

        return [
            'key' => "rev:{$word->id}",
            'type' => 'multiple_choice',
            'level_id' => $word->level_id,
            'word_id' => $word->id,
            'payload' => [
                'ask' => 'term',
                'prompt' => $word->meaning_vi,
                'options' => $options,
                'answerIndex' => $answer,
                'hintVi' => "{$word->term} — {$word->reading}",
            ],
        ];
    }

    /** Nhìn chữ Hán chọn pinyin. Từ có hai cách đọc thì bỏ. */
    private function readingChoice(Word $word): ?array
    {
        if ($this->language !== 'zh' || str_contains($word->reading, '/')) {
            return null;
        }

        // Phương án sai phải dài bằng từ đang hỏi, không thì đếm chữ là loại được.
        $pool = $this->byLevel[$word->level_id];
        $size = count($pool);
        $start = crc32("{$word->term}:py") % $size;
        $wrong = [];
        for ($i = 0; $i < $size && count($wrong) < self::OPTIONS - 1; $i++) {
            $other = $pool[($start + $i) % $size];
            if (mb_strlen($other->term) === mb_strlen($word->term) && ! str_contains($other->reading, '/')
                && ! in_array($other->reading, [$word->reading, ...$wrong], true)) {
                $wrong[] = $other->reading;
            }
        }
        if (count($wrong) < self::OPTIONS - 1) {
            return null;
        }
        [$options, $answer] = self::placeAnswer($word->reading, $wrong, "{$word->term}:py");

        return [
            'key' => "py:{$word->id}",
            'type' => 'multiple_choice',
            'level_id' => $word->level_id,
            'word_id' => $word->id,
            'payload' => [
                'ask' => 'reading',
                'prompt' => $word->term,
                'options' => $options,
                'answerIndex' => $answer,
                'hintVi' => $word->meaning_vi,
            ],
        ];
    }

    /** Điền lượng từ: 一 ___ 书 => 本. Bỏ danh từ chỉ đi với 个 vì hỏi cũng như không. */
    private function classifier(Word $word): ?array
    {
        $valid = $word->extra['classifiers'] ?? [];
        $groupOf = fn (string $one) => array_find_key(self::CLASSIFIER_GROUPS, fn (array $group) => in_array($one, $group, true));
        $right = array_find($valid, fn (string $one) => $groupOf($one) !== null);
        if ($right === null || ! str_contains($word->extra['pos'] ?? '', 'danh từ')) {
            return null;
        }

        $used = array_map($groupOf, $valid);
        $free = array_values(array_filter(
            self::CLASSIFIER_GROUPS,
            fn (int $key) => ! in_array($key, $used, true),
            ARRAY_FILTER_USE_KEY,
        ));
        usort($free, fn (array $a, array $b) => crc32($word->term.$a[0]) <=> crc32($word->term.$b[0]));
        $wrong = array_column(array_slice($free, 0, self::OPTIONS - 1), 0);
        [$options, $answer] = self::placeAnswer($right, $wrong, "{$word->term}:mw");

        return [
            'key' => "mw:{$word->id}",
            'type' => 'fill_blank',
            'level_id' => $word->level_id,
            'word_id' => $word->id,
            'payload' => [
                'sentence' => "一 ___ {$word->term}",
                'reading' => "yī ___ {$word->reading}",
                'translationVi' => "Chọn lượng từ đi với {$word->term} ({$word->meaning_vi})",
                'options' => $options,
                'blankIndex' => 2,
                'answerIndex' => $answer,
            ],
        ];
    }

    /** Bài đọc hiểu tự soạn, đi kèm module. */
    private function readings(): Collection
    {
        $levels = Level::where('language', $this->language)->pluck('id', 'code');
        $path = module_path('Content', "database/data/bai-doc-{$this->language}.json");
        $items = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);

        return collect($items)->map(fn (array $item) => [
            'key' => "read:{$this->language}:{$item['slug']}",
            'type' => 'reading',
            'level_id' => $levels[$item['level']],
            'word_id' => null,
            'payload' => array_diff_key($item, ['slug' => 1, 'level' => 1]),
        ]);
    }

    /** Chọn từ đúng ngữ pháp cho chỗ trống. */
    private function grammar(): Collection
    {
        $levels = Level::where('language', $this->language)->pluck('id', 'code');

        return collect(GrammarImporter::read($this->language))->flatMap(fn (array $point) => array_map(
            function (array $question, int $i) use ($point, $levels) {
                $key = "gram:{$this->language}:{$point['slug']}:{$i}";
                [$options, $answer] = self::placeAnswer($question['options'][0], array_slice($question['options'], 1), $key);

                return [
                    'key' => $key,
                    'type' => 'grammar',
                    'level_id' => $levels[$point['level']],
                    'word_id' => null,
                    'payload' => [
                        'title' => $point['title'],
                        'sentence' => $question['sentence'],
                        'translationVi' => $question['translationVi'],
                        'options' => $options,
                        'blankIndex' => mb_strpos($question['sentence'], '___'),
                        'answerIndex' => $answer,
                    ],
                ];
            },
            $point['questions'],
            array_keys($point['questions']),
        ))->values();
    }

    /**
     * Nghe một câu rồi chọn bản dịch đúng. Phương án sai là bản dịch của câu khác cùng cấp,
     * dài xấp xỉ và ít trùng tiếng với đáp án, để chỉ có một câu khớp với lời nghe được.
     *
     * @param  Collection<int, Sentence>  $sentences
     */
    private function listening(Collection $sentences): Collection
    {
        $rows = collect();

        foreach ($sentences->groupBy('level_id') as $levelId => $group) {
            $pool = $group->values()->all();
            $syllables = array_map(fn (Sentence $s) => self::syllablesOf($s->translation_vi), $pool);
            $size = count($pool);

            foreach ($pool as $index => $sentence) {
                $start = crc32("{$sentence->text}:hear") % $size;
                $picked = [];
                for ($i = 0; $i < $size && count($picked) < self::OPTIONS - 1; $i++) {
                    $other = ($start + $i) % $size;
                    $ratio = count($syllables[$other]) / max(1, count($syllables[$index]));
                    if ($ratio < 0.6 || $ratio > 1.7) {
                        continue;
                    }
                    foreach ([$index, ...$picked] as $used) {
                        $shared = count(array_intersect_key($syllables[$other], $syllables[$used]));
                        if ($shared * 2 > min(count($syllables[$other]), count($syllables[$used]))) {
                            continue 2;
                        }
                    }
                    $picked[] = $other;
                }
                if (count($picked) < self::OPTIONS - 1) {
                    continue;
                }

                $wrong = array_map(fn (int $i) => $pool[$i]->translation_vi, $picked);
                [$options, $answer] = self::placeAnswer($sentence->translation_vi, $wrong, "{$sentence->text}:hear");
                $rows->push([
                    'key' => "hear:{$sentence->id}",
                    'type' => 'listening',
                    'level_id' => $levelId,
                    'word_id' => $sentence->word_id,
                    'payload' => array_filter([
                        'ask' => 'listen',
                        'prompt' => $sentence->text,
                        'promptReading' => $sentence->reading,
                        'options' => $options,
                    ]) + ['answerIndex' => $answer],
                ]);
            }
        }

        return $rows;
    }

    /** @return array<string, true> các tiếng trong một câu tiếng Việt, mỗi tiếng một lần */
    private static function syllablesOf(string $text): array
    {
        return array_fill_keys(preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($text), flags: PREG_SPLIT_NO_EMPTY), true);
    }

    private function allMatching(): Collection
    {
        $groups = collect();

        foreach ($this->byLevel as $waiting) {
            while (count($waiting) >= self::PAIRS) {
                // Trong một nhóm không có hai từ gần nghĩa, kẻo ghép kiểu nào cũng đúng.
                $group = [];
                foreach ($waiting as $i => $word) {
                    if (! $this->similarToAny($word, $group)) {
                        $group[] = $word;
                        unset($waiting[$i]);
                    }
                    if (count($group) === self::PAIRS) {
                        $groups->push($this->matching(collect($group)));

                        continue 2;
                    }
                }
                break;
            }
        }

        return $groups;
    }

    private function matching(Collection $words): array
    {
        $first = $words->first();

        return [
            'key' => "match:{$first->id}",
            'type' => 'matching',
            'level_id' => $first->level_id,
            'word_id' => $first->id,
            'payload' => [
                'left' => $words->map(fn (Word $w) => ['id' => "w{$w->id}", 'text' => $w->term, 'reading' => $w->reading])
                    ->values()->all(),
                'right' => $words->sortBy(fn (Word $w) => crc32("{$w->term}:right"))
                    ->map(fn (Word $w) => ['id' => "w{$w->id}", 'text' => $w->meaning_vi])->values()->all(),
            ],
        ];
    }

    private function fromSentence(Sentence $sentence): Collection
    {
        $rows = collect();
        $base = ['level_id' => $sentence->level_id, 'word_id' => $sentence->word_id];
        $spoken = array_filter([
            'text' => $sentence->text,
            'reading' => $sentence->reading,
            'translationVi' => $sentence->translation_vi,
        ]);

        $rows->push([...$base, 'key' => "listen:{$sentence->id}", 'type' => 'dictation', 'payload' => $spoken]);
        $rows->push([...$base, 'key' => "speak:{$sentence->id}", 'type' => 'speaking', 'payload' => $spoken]);

        $word = $this->words->get($sentence->word_id);
        $wrong = $word ? $this->distractors($word) : null;
        if ($wrong !== null) {
            $rows->push([...$base, 'key' => "fill:{$sentence->id}", 'type' => 'fill_blank',
                'payload' => $this->fillBlank($sentence, $word, $wrong)]);
        }

        if (count($sentence->chunks) >= self::MIN_CHUNKS) {
            $rows->push([...$base, 'key' => "order:{$sentence->id}", 'type' => 'sentence_order', 'payload' => [
                'tokens' => self::scramble($sentence->chunks),
                'answer' => $sentence->chunks,
                'translationVi' => $sentence->translation_vi,
            ]]);
        }

        return $rows;
    }

    private function fillBlank(Sentence $sentence, Word $word, Collection $wrong): array
    {
        [$options, $answer] = self::placeAnswer($word->term, $wrong->pluck('term')->all(), $sentence->text);

        // Tiếng Anh phải khớp cả từ: "is" không được khoét vào giữa "this".
        $pattern = preg_quote($word->term, '/');
        $pattern = $this->language === 'zh' ? "/$pattern/u" : "/\\b$pattern\\b/iu";
        $blank = $this->language === 'zh' ? ' ___ ' : '___';
        $text = preg_replace($pattern, $blank, $sentence->text, 1);

        // Phiên âm cũng phải khoét, không thì lộ đáp án.
        $reading = $sentence->reading === null ? null
            : preg_replace('/'.preg_quote($word->reading, '/').'/iu', '___', $sentence->reading, 1, $hidden);

        return array_filter([
            'sentence' => trim($text),
            'reading' => $reading !== null && $hidden === 1 ? $reading : null,
            'translationVi' => $sentence->translation_vi,
            'options' => $options,
        ]) + [
            'blankIndex' => mb_strpos($text, '___'),
            'answerIndex' => $answer,
        ];
    }

    /**
     * Ba phương án nhiễu: cùng cấp, ưu tiên cùng từ loại, không từ nào gần nghĩa với đáp án
     * hay với nhau. Không gom đủ thì thôi, thà thiếu bài còn hơn ra đề mập mờ.
     */
    private function distractors(Word $word): ?Collection
    {
        $pool = $this->byLevel[$word->level_id];
        $size = count($pool);
        $start = crc32($word->term) % $size;

        $picked = [];
        foreach ([true, false] as $samePos) {
            for ($i = 0; $i < $size && count($picked) < self::OPTIONS - 1; $i++) {
                $candidate = $pool[($start + $i) % $size];
                if (($this->pos[$candidate->id] === $this->pos[$word->id]) === $samePos
                    && ! $this->similarToAny($candidate, [$word, ...$picked])) {
                    $picked[] = $candidate;
                }
            }
        }

        return count($picked) === self::OPTIONS - 1 ? collect($picked) : null;
    }

    /**
     * Hai từ chung một nét nghĩa ("hiệu sách" của bookshop và bookstore) thì coi là gần nghĩa.
     *
     * @param  list<Word>  $others
     */
    private function similarToAny(Word $word, array $others): bool
    {
        foreach ($others as $other) {
            foreach ($this->senses[$word->id] as $x) {
                foreach ($this->senses[$other->id] as $y) {
                    if (str_contains($x, $y) || str_contains($y, $x)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    /**
     * Các nét nghĩa, bỏ phần ghi chú trong ngoặc. Chèn khoảng trắng hai đầu để so theo tiếng:
     * "an" không bị coi là nằm trong "bàn".
     *
     * @return list<string>
     */
    private static function sensesOf(string $meaning): array
    {
        $plain = preg_replace('/\([^)]*\)/u', '', mb_strtolower($meaning));
        $senses = array_filter(array_map('trim', preg_split('/[;,]/', $plain)));

        return array_map(fn (string $sense) => " $sense ", array_values($senses) ?: [mb_strtolower($meaning)]);
    }

    /** @return array{0: list<string>, 1: int} */
    private static function placeAnswer(string $answer, array $wrong, string $seed): array
    {
        $index = crc32("$seed:answer") % (count($wrong) + 1);
        array_splice($wrong, $index, 0, [$answer]);

        return [$wrong, $index];
    }

    /** Xáo cố định, và không bao giờ ra lại đúng thứ tự ban đầu. */
    private static function scramble(array $chunks): array
    {
        $order = array_keys($chunks);
        usort($order, fn (int $a, int $b) => crc32($chunks[$a].$a) <=> crc32($chunks[$b].$b));
        $mixed = array_map(fn (int $i) => $chunks[$i], $order);

        return $mixed === $chunks ? array_reverse($chunks) : $mixed;
    }
}
