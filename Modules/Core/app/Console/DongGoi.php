<?php

namespace Modules\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Modules\Core\Services\DataPack;
use Modules\Core\Services\PackContents;
use RuntimeException;

/** Gói dữ liệu không nằm trong git (đề, băng nghe, tiến độ học) thành các file mã hoá để commit được. */
class DongGoi extends Command
{
    protected $signature = 'hoc:dong-goi {--ghi-de : Ghi đè cả khi gói đang có dữ liệu học mới hơn máy này}';

    protected $description = 'Gói đề, băng nghe và dữ liệu học thành file mã hoá để commit lên git';

    public function handle(): int
    {
        $folder = config('core.pack.path');
        try {
            $pack = new DataPack($this->key());
            foreach ([...PackContents::mediaPacks(), PackContents::DOCUMENTS] as $name) {
                $files = PackContents::files($name);
                if ($files !== []) {
                    $this->report($name, $pack->write("$folder/$name", $files), "$folder/$name");
                }
            }
            $this->packDatabase($pack, $folder);
        } catch (\Throwable $e) {
            report($e);
            $this->error("Đóng gói hỏng: {$e->getMessage()}");

            return self::FAILURE;
        }

        $this->info("Xong. Commit thư mục $folder; máy khác git pull rồi chạy: php artisan hoc:mo-goi");

        return self::SUCCESS;
    }

    private function packDatabase(DataPack $pack, string $folder): void
    {
        if (! PackContents::usesSqlite()) {
            $this->warn('Chỉ gói được cơ sở dữ liệu SQLite. MySQL thì dùng hoc:sao-luu.');

            return;
        }

        $temporary = sys_get_temp_dir().'/dong-goi-'.Str::random(12);
        File::ensureDirectoryExists("$temporary/cu");
        $target = "$folder/".PackContents::DATABASE;
        try {
            PackContents::exportDatabase("$temporary/hoc.sqlite");
            if (is_file($target) && ! $this->option('ghi-de')) {
                $pack->extract($target, "$temporary/cu");
                $packed = PackContents::lastActivity("$temporary/cu/hoc.sqlite");
                if ($packed > PackContents::lastActivity("$temporary/hoc.sqlite")) {
                    throw new RuntimeException("gói đang có dữ liệu học mới hơn máy này (lần học $packed). Chạy hoc:mo-goi trước, hoặc thêm --ghi-de để bỏ dữ liệu trong gói.");
                }
            }
            $this->report(PackContents::DATABASE, $pack->write($target, ['hoc.sqlite' => "$temporary/hoc.sqlite"]), $target);
        } finally {
            File::deleteDirectory($temporary);
        }
    }

    private function report(string $name, bool $written, string $file): void
    {
        $this->line(sprintf('%s: %s (%.1f MB)', $name, $written ? 'đã gói' : 'không đổi', filesize($file) / 1e6));
    }

    /** Chưa có khoá thì tạo một khoá ngẫu nhiên trong .env, trừ khi đã có gói khoá bằng khoá khác. */
    private function key(): string
    {
        if ($key = config('core.pack.key')) {
            return $key;
        }
        if (File::glob(config('core.pack.path').'/*.goi') !== []) {
            throw new RuntimeException('đã có gói nhưng .env thiếu GOI_KHOA. Chạy hoc:mo-goi và nhập khoá trước.');
        }
        $key = Str::random(40);
        MoGoi::rememberKey($key);
        $this->warn('Đã tạo khoá ở dòng GOI_KHOA trong .env. Cất khoá này vào nơi an toàn: mất khoá là không mở được gói.');

        return $key;
    }
}
