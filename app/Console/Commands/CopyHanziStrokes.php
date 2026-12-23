<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Modules\Content\Models\Word;

/**
 * Chép dữ liệu nét của riêng những chữ Hán đang có trong bảng `words` vào public/hanzi.
 * Gói hanzi-writer-data nặng 50 MB cho 9.580 chữ; chép hết thì vừa phí vừa khó đưa lên máy chủ.
 * Chạy lại sau mỗi lần nhập thêm từ.
 */
class CopyHanziStrokes extends Command
{
    protected $signature = 'hanzi:strokes {--force : Xoá sạch public/hanzi rồi chép lại}';

    protected $description = 'Chép dữ liệu thứ tự nét của các chữ Hán đang dùng vào public/hanzi';

    public function handle(): int
    {
        $source = base_path('node_modules/hanzi-writer-data');
        if (! is_dir($source)) {
            $this->error('Chưa có node_modules/hanzi-writer-data. Chạy `npm install` trước.');

            return self::FAILURE;
        }

        $target = public_path('hanzi');
        if ($this->option('force') && is_dir($target)) {
            array_map('unlink', glob($target.'/*.json') ?: []);
        }
        if (! is_dir($target)) {
            mkdir($target, 0o755, true);
        }

        $characters = $this->characters();
        $copied = 0;
        $missing = [];

        foreach ($characters as $char) {
            $from = $source.'/'.$char.'.json';
            if (! is_file($from)) {
                $missing[] = $char;

                continue;
            }
            copy($from, $target.'/'.$char.'.json');
            $copied++;
        }

        $this->info("Đã chép $copied/".count($characters).' chữ vào public/hanzi.');

        if ($missing !== []) {
            $this->warn('Không có dữ liệu nét cho: '.implode(' ', $missing));
        }

        return self::SUCCESS;
    }

    /** Mọi chữ Hán xuất hiện trong từ vựng tiếng Trung. */
    private function characters(): array
    {
        $terms = Word::language('zh')->pluck('term')->implode('');
        preg_match_all('/[\x{4e00}-\x{9fff}]/u', $terms, $matches);

        $unique = array_values(array_unique($matches[0]));
        sort($unique);

        return $unique;
    }
}
