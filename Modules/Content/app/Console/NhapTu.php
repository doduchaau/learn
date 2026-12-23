<?php

namespace Modules\Content\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\LazyCollection;
use Modules\Content\Models\Level;
use Modules\Content\Services\Import\Cedict;
use Modules\Content\Services\Import\CefrList;
use Modules\Content\Services\Import\GrammarImporter;
use Modules\Content\Services\Import\Ipa;
use Modules\Content\Services\Import\SentenceImporter;
use Modules\Content\Services\Import\WordImporter;
use Modules\Content\Services\StagePlanner;
use RuntimeException;

/**
 * Nhập từ vựng thật đủ sáu cấp: HSK 1–6 (đề cương HSK 3.0 + CC-CEDICT) và A1–C2 (CEFR-J, Octanove + ipa-dict).
 * Danh sách HSK, nghĩa tiếng Việt nháp, độ thông dụng và câu ví dụ nằm sẵn trong module
 * (dựng bằng `scripts/xay_du_lieu.py`); ba nguồn mở còn lại nặng nên tải về máy bằng `--tai`.
 */
class NhapTu extends Command
{
    protected $signature = 'hoc:nhap-tu
        {ngon-ngu? : zh hoặc en, bỏ trống là cả hai}
        {--cap= : Chỉ nhập tới hết cấp này, ví dụ HSK2 hoặc B1}
        {--tai : Tải (lại) các file nguồn trước khi nhập}
        {--thu-muc= : Nơi để file nguồn, mặc định storage/app/private/nguon}';

    protected $description = 'Nhập từ vựng và câu ví dụ HSK 1–6, A1–C2 vào cơ sở dữ liệu';

    private const CEFRJ = 'https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/';

    private const SOURCES = [
        'zh' => [
            'cedict.txt.gz' => 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz',
        ],
        'en' => [
            'cefrj.csv' => self::CEFRJ.'cefrj-vocabulary-profile-1.5.csv',
            'octanove.csv' => self::CEFRJ.'octanove-vocabulary-profile-c1c2-1.0.csv',
            'ipa.txt' => 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_US.txt',
        ],
    ];

    public function handle(WordImporter $importer, SentenceImporter $sentenceImporter, GrammarImporter $grammarImporter): int
    {
        $languages = $this->argument('ngon-ngu') ? [$this->argument('ngon-ngu')] : ['zh', 'en'];
        if (array_diff($languages, ['zh', 'en'])) {
            $this->error('Ngôn ngữ chỉ có zh hoặc en.');

            return self::FAILURE;
        }

        if ($this->option('cap') && ! Level::whereIn('language', $languages)->where('code', $this->option('cap'))->exists()) {
            $this->error("Không có cấp {$this->option('cap')}.");

            return self::FAILURE;
        }

        try {
            foreach ($languages as $language) {
                if ($this->option('tai')) {
                    $this->download($language);
                }

                $levels = $this->levels($language);
                $rows = $language === 'zh' ? $this->chinese($levels) : $this->english($levels);
                $result = $importer->import($language, $rows);
                StagePlanner::assign($language);
                $sentences = $sentenceImporter->import($language, array_values(array_filter(
                    [...$this->bundled("cau-{$language}.tsv"), ...$this->bundled("cau-tatoeba-{$language}.tsv")],
                    fn (array $row) => in_array($row['level'], $levels, true),
                )));
                $grammar = $grammarImporter->import($language, $levels);
                $this->info("$language: thêm {$result['created']} từ, cập nhật {$result['updated']} từ, {$sentences} câu ví dụ, {$grammar} điểm ngữ pháp.");
            }
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->line('Chạy tiếp `php artisan hoc:sinh-bai-tap` để có bài tập cho các từ và câu này.');
        if (in_array('zh', $languages, true)) {
            $this->line('Chạy tiếp `npm run hanzi` để có dữ liệu nét của các chữ mới.');
        }

        return self::SUCCESS;
    }

    /** Mã các cấp sẽ nhập, từ thấp lên; `--cap` không thuộc ngôn ngữ này thì nhập đủ. */
    private function levels(string $language): array
    {
        $codes = Level::where('language', $language)->orderBy('order')->pluck('code');
        $last = $codes->search($this->option('cap'));

        return ($last === false ? $codes : $codes->take($last + 1))->all();
    }

    private function chinese(array $levels): array
    {
        $list = array_values(array_filter(
            [...$this->bundled('hsk-1-2.tsv'), ...$this->bundled('hsk-3-6.tsv')],
            fn (array $item) => in_array($item['level'], $levels, true),
        ));
        $classifiers = array_column($this->bundled('luong-tu.tsv'), 'classifiers', 'term');
        $ranks = array_column($this->bundled('tan-suat-zh.tsv'), 'rank', 'term');
        $topics = $this->topics('zh');
        $cedict = new Cedict($this->source('cedict.txt.gz'), array_column($list, 'term'));

        $rows = [];
        $missing = [];
        foreach ($list as $item) {
            $entry = $cedict->find($item['term'], $item['reading']);
            if ($entry === null) {
                $missing[] = $item['term'];
            }

            $rows[] = [
                'level' => $item['level'],
                'term' => $item['term'],
                'reading' => $item['reading'],
                'meaning_vi' => $item['meaning_vi'],
                'meaning_en' => $entry['meaning'] ?? null,
                'topic' => $topics[$item['term']] ?? null,
                'extra' => array_filter([
                    'pinyin' => $item['reading'],
                    'traditional' => $entry['traditional'] ?? null,
                    'pos' => $item['pos'],
                    'classifiers' => isset($classifiers[$item['term']]) ? explode(' ', $classifiers[$item['term']]) : null,
                ]),
                'frequency_rank' => isset($ranks[$item['term']]) ? (int) $ranks[$item['term']] : null,
                'source' => $entry ? 'HSK 3.0, CC-CEDICT' : 'HSK 3.0',
            ];
        }
        $this->warnMissing('CC-CEDICT không có mục khớp', $missing);

        return $rows;
    }

    private function english(array $levels): array
    {
        $list = new CefrList;
        $list->add($this->source('cefrj.csv'));
        $list->add($this->source('octanove.csv'));

        $entries = $list->forLevels($levels);
        $ipa = new Ipa($this->source('ipa.txt'), array_column($entries, 'term'));
        $meanings = [];
        foreach ([...$this->bundled('cefrj-a1-a2-nghia.tsv'), ...$this->bundled('cefrj-b1-c2-nghia.tsv')] as $item) {
            $meanings[mb_strtolower($item['term'])] = $item['meaning_vi'];
        }

        $ranks = array_column($this->bundled('tan-suat-en.tsv'), 'rank', 'term');
        $topics = $this->topics('en');

        $rows = [];
        $noMeaning = [];
        $noIpa = [];
        foreach ($entries as $entry) {
            $meaning = $meanings[mb_strtolower($entry['term'])] ?? null;
            if ($meaning === null) {
                $noMeaning[] = $entry['term'];

                continue;
            }

            $reading = $ipa->find($entry['term']);
            if ($reading === null) {
                $noIpa[] = $entry['term'];
            }

            $rows[] = [
                'level' => $entry['level'],
                'term' => $entry['term'],
                'reading' => $reading ?? '',
                'meaning_vi' => $meaning,
                'meaning_en' => null,
                'topic' => $topics[mb_strtolower($entry['term'])] ?? $entry['topic'],
                'extra' => array_filter([
                    'ipa' => $reading,
                    'pos' => implode(', ', $entry['pos']),
                    'variants' => $entry['variants'],
                ]),
                'frequency_rank' => isset($ranks[mb_strtolower($entry['term'])]) ? (int) $ranks[mb_strtolower($entry['term'])] : null,
                'source' => in_array($entry['level'], ['C1', 'C2'], true) ? 'Octanove' : 'CEFR-J',
            ];
        }
        $this->warnMissing('Bỏ qua vì chưa có nghĩa tiếng Việt', $noMeaning);
        $this->warnMissing('Không có phiên âm', $noIpa);

        // Tổng số từ từng cấp trong seeder chỉ là ước lượng; có nguồn thật thì lấy số thật.
        foreach ($list->cumulativeTotals() as $code => $total) {
            Level::where('language', 'en')->where('code', $code)->update(['vocab_total' => $total]);
        }

        return $rows;
    }

    private function warnMissing(string $what, array $terms): void
    {
        if ($terms !== []) {
            $this->warn("$what (".count($terms).'): '.implode(', ', $terms));
        }
    }

    private function directory(): string
    {
        return $this->option('thu-muc') ?: storage_path('app/private/nguon');
    }

    private function download(string $language): void
    {
        if (! is_dir($this->directory())) {
            mkdir($this->directory(), 0o755, true);
        }

        foreach (self::SOURCES[$language] as $name => $url) {
            $this->line("Đang tải {$name}…");
            $response = Http::timeout(120)->get($url);
            if ($response->failed()) {
                throw new RuntimeException("Tải $name hỏng (HTTP {$response->status()}): $url");
            }
            file_put_contents($this->directory().'/'.$name, $response->body());
        }
    }

    /** Đọc từng dòng một file nguồn; gzopen đọc được cả file nén lẫn không nén. */
    private function source(string $name): LazyCollection
    {
        $path = $this->directory().'/'.$name;
        if (! is_file($path)) {
            throw new RuntimeException("Thiếu $path. Chạy lại với --tai để tải nguồn.");
        }

        return LazyCollection::make(function () use ($path) {
            $handle = gzopen($path, 'rb');
            try {
                while (($line = gzgets($handle)) !== false) {
                    yield $line;
                }
            } finally {
                gzclose($handle);
            }
        });
    }

    /** @return array<string, string> từ => chủ đề; từ nằm ở hai chủ đề thì lấy chủ đề đứng trước */
    private function topics(string $language): array
    {
        $topics = [];
        foreach ($this->bundled("chu-de-{$language}.tsv") as $row) {
            $topics += array_fill_keys(explode('|', $row['terms']), $row['topic']);
        }

        return $topics;
    }

    /** File TSV đi kèm module, dòng đầu là tên cột. */
    private function bundled(string $name): array
    {
        $lines = file(__DIR__.'/../../database/data/'.$name, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        $header = explode("\t", array_shift($lines));

        return array_map(fn (string $line) => array_combine($header, explode("\t", $line)), $lines);
    }
}
