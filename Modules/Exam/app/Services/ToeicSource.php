<?php

namespace Modules\Exam\Services;

use RuntimeException;

/**
 * Đọc hai tài liệu miễn phí của ETS thành file đề cho `hoc:nhap-de`:
 *  - "TOEIC Listening and Reading: A Complete Practice Test developed by ETS" (2017, 200 câu, có đáp án và lời thoại);
 *  - "TOEIC Speaking and Writing Sample Tests" (2025).
 *
 * Mã nguồn chỉ giữ vị trí hình và cách tách, không giữ nội dung đề: đề là của ETS, chỉ dùng để tự ôn.
 * Vị trí đo trên đúng hai bản PDF này nên lệnh nhập kiểm mã băm của file trước khi đọc.
 */
class ToeicSource
{
    public const FILES = [
        'lr' => [
            'name' => 'ets-toeic-lr.pdf',
            'url' => 'https://siteresources.blob.core.windows.net/siteresourcescontainer/hauportal/media/root/orfeas/ets/toeic/toeic_sample-test_a4_64pg_v30.pdf',
            'sha256' => '1f35d7f155798b57ce41cf91ec20ec7f210be212e20ce5f18a3f44aa1a014e15',
        ],
        'sw' => [
            'name' => 'ets-toeic-sw.pdf',
            'url' => 'https://www.ets.org/content/dam/ets-org/pdfs/toeic/toeic-speaking-writing-sample-tests.pdf',
            'sha256' => 'd0d300d4f5a48a3b47d24c9de69ff69e0d2291e9d39959679d127968cd145893',
        ],
    ];

    /** Hình trong đề Nghe – Đọc: tên file => [trang, trái, trên, phải, dưới], theo % khổ trang. */
    public const LR_CROPS = [
        'tranh-1.jpg' => [3, 33.4, 9.8, 74.6, 48.4], 'tranh-2.jpg' => [3, 23.7, 51.8, 84.4, 80.2],
        'tranh-3.jpg' => [4, 15.7, 9.8, 76.5, 45.2], 'tranh-4.jpg' => [4, 15.7, 48.1, 76.5, 76.6],
        'tranh-5.jpg' => [5, 36.8, 10, 73, 48.4], 'tranh-6.jpg' => [5, 24.7, 50.3, 85.2, 84.6],
        'cau-62.jpg' => [9, 55.5, 8, 84.8, 30.6], 'cau-65.jpg' => [10, 11.6, 8.2, 48, 18.4],
        'cau-68.jpg' => [10, 49, 8.2, 84.2, 27.4], 'cau-95.jpg' => [13, 15, 8.2, 50.2, 23.2],
        'cau-98.jpg' => [13, 59, 8.2, 82, 23.8],
        'cau-131.jpg' => [17, 14.8, 23, 88.4, 68.9], 'cau-135.jpg' => [18, 11.6, 13.8, 84.2, 54.4],
        'cau-139.jpg' => [19, 14.8, 13.8, 88.4, 42.7], 'cau-143.jpg' => [20, 11.8, 11.7, 85.4, 51.6],
        'cau-147.jpg' => [21, 23.2, 24, 79.8, 59.4], 'cau-149.jpg' => [22, 16.2, 11.9, 80.2, 53.8],
        'cau-151.jpg' => [23, 25, 11.9, 77.5, 47.9], 'cau-153.jpg' => [24, 22.7, 11.8, 74.2, 60.9],
        'cau-156.jpg' => [25, 14.8, 12.4, 88.4, 63.4], 'cau-158.jpg' => [26, 14.5, 11.8, 82, 29.3],
        'cau-161.jpg' => [27, 24, 11.2, 79, 41], 'cau-164.jpg' => [28, 12.4, 12, 84.6, 53],
        'cau-168.jpg' => [29, 21.8, 11.4, 81.4, 46.2], 'cau-172.jpg' => [30, 15.8, 12, 81.2, 84.8],
        'cau-176a.jpg' => [32, 12, 11.6, 84.4, 41.4], 'cau-176b.jpg' => [32, 25.3, 42.7, 68.7, 82.9],
        'cau-181a.jpg' => [34, 25, 12.3, 72.4, 36.4], 'cau-181b.jpg' => [34, 11.6, 37.9, 85.6, 69.2],
        'cau-186a.jpg' => [36, 12.4, 11.4, 80.9, 45], 'cau-186b.jpg' => [36, 12.4, 45.4, 81, 88.5],
        'cau-186c.jpg' => [37, 15.3, 8.3, 83.8, 40.8], 'cau-191a.jpg' => [38, 12.4, 11.4, 80.8, 37.7],
        'cau-191b.jpg' => [38, 14.4, 39, 79.6, 65.9], 'cau-191c.jpg' => [39, 15.8, 8.3, 84, 42.2],
        'cau-196a.jpg' => [40, 16.6, 11.4, 84.3, 53.3], 'cau-196b.jpg' => [40, 19.6, 54.2, 81.6, 71.7],
        'cau-196c.jpg' => [41, 18.7, 8.4, 85.5, 35.8],
    ];

    public const SW_CROPS = [
        'noi-3.jpg' => [4, 32.2, 45, 67.4, 75.5],
        'noi-8.jpg' => [6, 12.4, 28.8, 87.4, 63.4],
        'viet-1.jpg' => [9, 22.8, 36.2, 77.8, 63.5],
    ];

    private const BORROWED_NOTE = 'Câu bổ sung: ngữ liệu của ETS (lấy từ đề Nghe – Đọc), yêu cầu do web đặt theo đúng dạng bài.';

    /** Nhóm câu của Part 6 và 7: câu đầu => câu cuối. */
    private const READING_GROUPS = [
        131 => 134, 135 => 138, 139 => 142, 143 => 146,
        147 => 148, 149 => 150, 151 => 152, 153 => 155, 156 => 157, 158 => 160, 161 => 163, 164 => 167, 168 => 171, 172 => 175,
        176 => 180, 181 => 185, 186 => 190, 191 => 195, 196 => 200,
    ];

    /**
     * Câu có phương án (D) dài hơn một dòng: số dòng nối thêm. Ở chế độ -raw, bài đọc nằm ngay sau câu cuối trang
     * mà không có gì ngăn cách, nên phải biết trước để không gộp nhầm.
     */
    private const LONG_LAST_OPTION = [
        37 => 1, 47 => 1, 52 => 1, 53 => 1, 56 => 1, 57 => 1, 82 => 1, 87 => 1, 93 => 1, 134 => 1, 138 => 1, 142 => 1, 144 => 1,
        148 => 1, 149 => 1, 151 => 1, 152 => 1, 157 => 1, 160 => 1, 161 => 1, 163 => 1, 164 => 1, 172 => 1, 174 => 1, 177 => 1,
        181 => 1, 184 => 1, 186 => 1, 187 => 1, 188 => 1, 191 => 2, 194 => 1, 196 => 1, 197 => 1,
    ];

    /** @return array<string, mixed> file đề Nghe – Đọc */
    public static function listeningReading(string $text): array
    {
        $key = self::answerKey($text);
        $questions = self::questions(self::between($text, "\nPART 3\n", "\nPRACTICE TEST ANSWER SHEET"));
        $script = self::script($text);

        $item = fn (int $no) => ['prompt' => $questions[$no]['prompt'], 'options' => $questions[$no]['options'], 'answer' => $key[$no]];
        $parts = ['L1' => [], 'L2' => [], 'L3' => [], 'L4' => [], 'R5' => [], 'R6' => [], 'R7' => []];

        foreach (range(1, 31) as $no) {
            $parts[$no <= 6 ? 'L1' : 'L2'][] = array_filter([
                'image' => $no <= 6 ? "tranh-$no.jpg" : null,
                'items' => [['options' => $no <= 6 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'], 'answer' => $key[$no], 'script' => $script[$no]]],
            ]);
        }
        for ($first = 32; $first <= 98; $first += 3) {
            $parts[$first < 71 ? 'L3' : 'L4'][] = array_filter([
                'image' => isset(self::LR_CROPS["cau-$first.jpg"]) ? "cau-$first.jpg" : null,
                'script' => $script["$first-".($first + 2)],
                'items' => array_map(fn (int $no) => $item($no) + ['script' => $script[$no]], range($first, $first + 2)),
            ]);
        }
        foreach ([101, 111, 121] as $first) {
            $parts['R5'][] = ['items' => array_map($item, range($first, $first + 9))];
        }
        foreach (self::READING_GROUPS as $first => $last) {
            $images = array_values(array_filter(array_keys(self::LR_CROPS), fn (string $name) => preg_match("/^cau-{$first}[a-c]?\\.jpg$/", $name)));
            $parts[$first < 147 ? 'R6' : 'R7'][] = ['images' => $images, 'items' => array_map($item, range($first, $last))];
        }

        return [
            'slug' => 'ets-toeic-lr-2017', 'level' => ToeicBlueprint::LISTENING_READING,
            'title' => 'ETS TOEIC Listening & Reading · Đề đầy đủ 200 câu',
            'source' => 'A Complete Practice Test developed by ETS, © 2017 Educational Testing Service',
            'parts' => $parts,
        ];
    }

    /**
     * Tài liệu của ETS chỉ in một ví dụ cho mỗi dạng, nên các câu còn lại dùng ngữ liệu từ đề Nghe – Đọc và ghi chú rõ.
     *
     * @return array<string, mixed> file đề Nói – Viết
     */
    public static function speakingWriting(string $text, string $listeningReadingText): array
    {
        $flat = fn (string $start, string $end) => self::flat(self::between($text, $start, $end));
        $ask = fn (string $question, int $times = 1) => [
            'prompt' => $question, 'script' => array_fill(0, $times, ['who' => 'N', 'text' => $question, 'pause' => 1]),
        ];
        $television = self::between($text, 'Example 1:', 'Example 2:');
        $interview = self::flat(str_replace("partici-\n", 'partici', self::between($television, '(Narrator):', "\nQuestion 5:")));
        $conference = self::between($text, 'provided. You', 'Question 11: Express');
        // Chỉ lấy nửa đầu bài quảng cáo, vừa sức đọc trong 45 giây.
        $advertisement = strstr(collect(self::script($listeningReadingText)['86-88'])->firstWhere('who', 'M-Cn')['text'], " Don't waste time", true);
        $borrow = fn (array $item) => ['note' => self::BORROWED_NOTE] + $item;

        $essay = 'There are many ways '.$flat("\nThere are many ways", "\n\n");
        $opinion = $flat("Question:\n(Narrator):", "\n\n");
        $email = trim(self::between($text, "Directions: Read the e-mail.\n", "\nDirections: Respond"));
        [$header, $body] = explode("\nWelcome!", $email, 2);

        return [
            'slug' => 'ets-toeic-sw-2025', 'level' => ToeicBlueprint::SPEAKING_WRITING,
            'title' => 'ETS TOEIC Speaking & Writing · Đủ 19 câu',
            'source' => 'TOEIC Speaking & Writing Sample Tests, © 2025 ETS; câu bổ sung có ghi chú riêng',
            'parts' => [
                'S1' => [
                    ['items' => [['prompt' => 'Read the text aloud.', 'passage' => "If you're shopping".str_replace('been"A', 'been "A', $flat("\nIf you're shopping", "\nQuestions 3"))]]],
                    ['items' => [$borrow(['prompt' => 'Read the text aloud.', 'passage' => $advertisement])]],
                ],
                'S2' => [
                    ['items' => [['prompt' => 'Describe the picture in as much detail as you can.', 'image' => 'noi-3.jpg']]],
                    ['items' => [$borrow(['prompt' => 'Describe the picture in as much detail as you can.', 'image' => 'tranh-2.jpg'])]],
                ],
                'S3' => [[
                    'passage' => $interview,
                    'script' => [['who' => 'N', 'text' => $interview, 'pause' => 1]],
                    'items' => [
                        $ask(self::flat(self::between($television, 'Question 5:', 'Question 6:'))),
                        $ask(self::flat(self::between($television, 'Question 6:', 'Question 7:'))),
                        $ask(self::flat(explode('Question 7:', $television, 2)[1])),
                    ],
                ]],
                'S4' => [[
                    'image' => 'noi-8.jpg',
                    'script' => [['who' => 'N', 'text' => self::flat(self::between($conference, '(Narrator):', "\nQuestion 8:")), 'pause' => 1]],
                    'items' => [
                        $ask(self::flat(self::between($conference, 'Question 8:', 'Question 9:'))),
                        $ask(self::flat(self::between($conference, 'Question 9:', 'Question 10:'))),
                        // Câu 10 được đọc hai lần, đúng như bài thi thật.
                        $ask(self::flat(explode("\n\n", explode('Question 10:', $conference, 2)[1])[0]), 2),
                    ],
                ]],
                'S5' => [['items' => [$ask($opinion)]]],
                'W1' => array_map(fn (array $item) => ['items' => [$item]], [
                    ['prompt' => 'airport terminal / so', 'image' => 'viet-1.jpg'],
                    $borrow(['prompt' => 'sweep / deck', 'image' => 'tranh-3.jpg']),
                    $borrow(['prompt' => 'wait / while', 'image' => 'tranh-4.jpg']),
                    $borrow(['prompt' => 'painting / above', 'image' => 'tranh-5.jpg']),
                    $borrow(['prompt' => 'move / table', 'image' => 'tranh-6.jpg']),
                ]),
                'W2' => [
                    ['passage' => trim($header)."\n\nWelcome! ".self::flat($body), 'items' => [['prompt' => self::flat(self::between($text, 'Directions: Respond to the e-mail.', 'information.')).' information.']]],
                    ['image' => 'cau-176a.jpg', 'items' => [$borrow(['prompt' => 'Respond as if you are Mai Wu. In your e-mail to Alberto Ortega, thank him for the interview and ask TWO questions about the article.'])]],
                ],
                'W3' => [['items' => [['prompt' => $essay]]]],
            ],
        ];
    }

    /** @return array<int, string> số câu => chữ cái */
    private static function answerKey(string $text): array
    {
        $table = self::between($text, "\nPRACTICE TEST Answer Key", 'SCRIPT FOR THE LISTENING');
        preg_match_all('/^(\d{1,3}) ([A-D])$/m', $table, $rows, PREG_SET_ORDER);
        $key = [];
        foreach ($rows as [, $no, $letter]) {
            $key[(int) $no] = $letter;
        }
        if (array_diff(range(1, 200), array_keys($key)) !== []) {
            throw new RuntimeException('Không đọc đủ 200 đáp án trong file PDF.');
        }

        return $key;
    }

    /** @return array<int, array{prompt: string, options: list<string>}> */
    private static function questions(string $text): array
    {
        $found = [];
        $no = $option = null;
        $extra = 0;
        foreach (explode("\n", $text) as $line) {
            if (preg_match('/^(\d{2,3})\. (.+)$/', $line, $m) && $m[1] >= 32 && $m[1] <= 200 && ! isset($found[(int) $m[1]])) {
                $no = (int) $m[1];
                $option = null;
                $found[$no] = ['prompt' => '', 'options' => []];
                $line = $m[2];
            }
            if ($no === null) {
                continue;
            }
            if (preg_match('/^\(([A-D])\) (.+)$/', $line, $m)) {
                $option = $m[1];
                $found[$no]['options'][] = $m[2];
                $extra = $option === 'D' ? (self::LONG_LAST_OPTION[$no] ?? 0) : PHP_INT_MAX;
            } elseif ($option === null) {
                $found[$no]['prompt'] = trim($found[$no]['prompt'].' '.$line);
            } elseif ($extra-- > 0) {
                $found[$no]['options'][array_key_last($found[$no]['options'])] .= ' '.trim($line);
            } else {
                $no = null;
            }
        }
        foreach (range(32, 200) as $number) {
            if (count($found[$number]['options'] ?? []) !== 4) {
                throw new RuntimeException("Không tách được câu $number trong file PDF.");
            }
        }

        return $found;
    }

    /**
     * Lời thoại phần Nghe. Khoá là số câu, hoặc "32-34" cho đoạn dùng chung của ba câu.
     *
     * @return array<int|string, list<array{who: string, text: string, pause?: int}>>
     */
    private static function script(string $text): array
    {
        $body = self::between($text, 'Now Part 1 will begin.', 'This is the end of the Listening test.');
        $script = [];
        $key = null;
        foreach (explode("\n", $body) as $line) {
            if (trim($line) === '' || preg_match('/TOEIC® Listening and Reading Practice ?Test/', $line)) {
                continue;
            }
            if (preg_match('/^\(N\) Questions (\d+) through (\d+) /', $line, $m)) {
                $key = "$m[1]-$m[2]";
            } elseif (preg_match('/^(\d{1,3})\. ?(\(.+)$/', $line, $m)) {
                $key = (int) $m[1];
                $line = $m[2];
            } elseif (preg_match('/^\(N\) /', $line)) {
                // Lời dẫn chung: "Go on to the next page", hướng dẫn đầu phần.
                $key = null;
            }
            if ($key === null) {
                continue;
            }
            if (preg_match('/^\((N|[MW]-[A-Z][a-z])\) ?(.*)$/', $line, $m)) {
                $script[$key][] = ['who' => $m[1], 'text' => $m[2]];
            } elseif (preg_match('/^\([A-D]\) /', $line)) {
                $script[$key][] = ['who' => end($script[$key])['who'], 'text' => $line];
            } else {
                $script[$key][array_key_last($script[$key])]['text'] .= ' '.$line;
            }
        }

        return array_map(fn (array $lines) => array_map(self::spoken(...), $lines), $script);
    }

    /** Bỏ các ký hiệu đạo diễn khỏi lời thoại, đổi "[8 seconds]" thành quãng nghỉ. */
    private static function spoken(array $line): array
    {
        $pause = preg_match('/[\[(](\d+) seconds?[\])]/', $line['text'], $m) ? (int) $m[1] : 0;
        $text = preg_replace(['/[\[(]\d+ seconds?[\])]/', '/\[[^\]]*\]/', '#//#', '/\s+([?.,!])/', '/\s+/'], ['', '', '', '$1', ' '], $line['text']);

        return array_filter(['who' => $line['who'], 'text' => trim($text), 'pause' => $pause]);
    }

    private static function between(string $text, string $start, string $end): string
    {
        $from = strpos($text, $start);
        $to = $from === false ? false : strpos($text, $end, $from + strlen($start));
        if ($to === false) {
            throw new RuntimeException('File PDF không có đoạn "'.trim($start).'".');
        }

        return substr($text, $from + strlen($start), $to - $from - strlen($start));
    }

    private static function flat(string $text): string
    {
        return trim(preg_replace('/\s+/', ' ', $text));
    }
}
