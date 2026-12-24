<?php

namespace Modules\Exam\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use JsonException;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Services\Blueprints;
use Modules\Exam\Services\MockPaper;

/**
 * Nhập đề thi thử từ file JSON. Âm thanh và tranh để cùng thư mục với file đề,
 * lệnh tự chép sang public/de-thi/<slug> (đề TOEIC: storage/app/private/de-thi/<slug>). Đề sai cấu trúc thì báo hết lỗi và không ghi gì.
 */
class NhapDe extends Command
{
    protected $signature = 'hoc:nhap-de
        {file?* : File đề .json, bỏ trống thì nhập các đề mẫu đi kèm}
        {--mau= : Tạo file đề trống đúng cấu trúc một cấp, ví dụ --mau=HSK4 hoặc --mau=TOEIC-LR}';

    protected $description = 'Nhập đề thi thử HSK hoặc TOEIC, hoặc tạo file đề trống để điền';

    public function handle(): int
    {
        if ($this->option('mau')) {
            return $this->skeleton();
        }

        $files = $this->argument('file') ?: glob(__DIR__.'/../../database/data/de-mau-*.json');
        $failed = false;
        foreach ($files as $file) {
            $failed = ! $this->import($file) || $failed;
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    private function import(string $file): bool
    {
        if (! is_file($file)) {
            $this->error("Không thấy file $file.");

            return false;
        }
        try {
            $raw = json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            $this->error("$file không phải JSON hợp lệ: {$e->getMessage()}");

            return false;
        }

        ['content' => $content, 'errors' => $errors, 'media' => $media, 'count' => $count] = MockPaper::read((array) $raw);
        $folder = dirname($file);
        $target = Blueprints::mediaFolder((string) ($raw['level'] ?? ''), (string) ($raw['slug'] ?? ''));
        // File đã nhập từ trước thì khỏi cần để bản thứ hai cạnh file đề.
        $missing = array_filter($media, fn (string $name) => ! is_file("$folder/$name"));
        foreach ($missing as $name) {
            if (! is_file("$target/$name")) {
                $errors[] = "Thiếu file $name bên cạnh file đề.";
            }
        }
        if ($errors !== []) {
            $this->error("$file: ".count($errors).' lỗi, chưa nhập.');
            array_map(fn (string $error) => $this->line("  - $error"), $errors);

            return false;
        }

        if ($media !== []) {
            File::ensureDirectoryExists($target);
            foreach (array_diff($media, $missing) as $name) {
                File::copy("$folder/$name", "$target/$name");
            }
        }

        MockExam::updateOrCreate(['slug' => $raw['slug']], [
            'language' => Blueprints::language($raw['level']),
            'level_code' => $raw['level'],
            'title' => $raw['title'],
            'source' => ($raw['source'] ?? '') ?: null,
            'is_sample' => (bool) ($raw['sample'] ?? false),
            'duration_min' => max(1, (int) ($raw['durationMin'] ?? Blueprints::duration($raw['level']))),
            'question_count' => $count,
            'content' => $content,
        ]);
        $this->info("Đã nhập {$raw['title']} ($count câu).");

        return true;
    }

    private function skeleton(): int
    {
        $level = strtoupper($this->option('mau'));
        if (! in_array($level, Blueprints::levels(), true)) {
            $this->error('Chỉ có khung cho '.implode(', ', Blueprints::levels()).'.');

            return self::FAILURE;
        }
        $file = $this->argument('file')[0] ?? 'de-'.strtolower($level).'.json';
        if (file_exists($file)) {
            $this->error("$file đã có, không ghi đè.");

            return self::FAILURE;
        }
        file_put_contents($file, json_encode(
            MockPaper::skeleton($level), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR,
        ));
        $this->info("Đã tạo $file. Điền xong chạy: php artisan hoc:nhap-de $file");

        return self::SUCCESS;
    }
}
