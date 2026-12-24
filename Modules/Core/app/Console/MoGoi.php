<?php

namespace Modules\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Modules\Core\Services\DataPack;
use Modules\Core\Services\PackContents;
use RuntimeException;

/** Mở các gói đi theo git ra đúng chỗ trên máy này. Dữ liệu học mới hơn gói thì không bị ghi đè. */
class MoGoi extends Command
{
    protected $signature = 'hoc:mo-goi {--ghi-de : Lấy theo gói cả khi máy này có dữ liệu mới hơn hoặc file đã sửa}';

    protected $description = 'Mở gói đề, băng nghe và dữ liệu học đi kèm git';

    public function handle(): int
    {
        $packs = File::glob(config('core.pack.path').'/*.goi');
        if ($packs === []) {
            $this->error('Chưa có gói nào trong '.config('core.pack.path').'.');

            return self::FAILURE;
        }

        $temporary = sys_get_temp_dir().'/mo-goi-'.Str::random(12);
        $complete = true;
        try {
            $asked = config('core.pack.key') ? null : trim((string) $this->secret('Khoá gói dữ liệu (dòng GOI_KHOA trong .env ở máy cũ)'));
            $pack = new DataPack($asked ?? config('core.pack.key'));
            foreach ($packs as $i => $file) {
                $complete = (basename($file) === PackContents::DATABASE
                    ? $this->openDatabase($pack, $file, "$temporary/$i")
                    : $this->openFiles($pack, $file, "$temporary/$i")) && $complete;
                if ($asked !== null) {
                    // Mở được một gói rồi mới ghi khoá, để không lưu khoá gõ sai.
                    self::rememberKey($asked);
                    $asked = null;
                }
                File::deleteDirectory("$temporary/$i");
            }
        } catch (\Throwable $e) {
            report($e);
            $this->error("Mở gói hỏng: {$e->getMessage()}");

            return self::FAILURE;
        } finally {
            File::deleteDirectory($temporary);
        }

        $complete ? $this->info('Đã mở đủ các gói.') : $this->warn('Có phần được giữ theo máy này. Muốn lấy hết theo gói thì thêm --ghi-de.');

        return self::SUCCESS;
    }

    public static function rememberKey(string $key): void
    {
        $file = app()->environmentFilePath();
        $env = is_file($file) ? file_get_contents($file) : '';
        $line = 'GOI_KHOA="'.addcslashes($key, '"\\$').'"';
        $env = preg_match('/^GOI_KHOA=.*$/m', $env)
            ? preg_replace_callback('/^GOI_KHOA=.*$/m', fn () => $line, $env, 1)
            : rtrim($env)."\n\n$line\n";
        if (file_put_contents($file, $env) === false) {
            throw new RuntimeException("Không ghi được khoá vào $file.");
        }
        config(['core.pack.key' => $key]);
    }

    private function openFiles(DataPack $pack, string $file, string $temporary): bool
    {
        $name = basename($file);
        if ($pack->matches($file, PackContents::files($name))) {
            $this->line("$name: đã đủ");

            return true;
        }

        $written = $kept = 0;
        foreach ($pack->extract($file, $temporary) as $entry) {
            $target = PackContents::root()."/$entry";
            if (is_file($target)) {
                if (hash_file('sha256', $target) === hash_file('sha256', "$temporary/$entry")) {
                    continue;
                }
                if (! $this->option('ghi-de')) {
                    $kept++;

                    continue;
                }
            }
            File::ensureDirectoryExists(dirname($target));
            if (! copy("$temporary/$entry", $target)) {
                throw new RuntimeException("Không ghi được $target.");
            }
            $written++;
        }
        $this->line("$name: ghi $written file".($kept > 0 ? ", giữ $kept file trên máy này vì khác gói" : ''));

        return $kept === 0;
    }

    private function openDatabase(DataPack $pack, string $file, string $temporary): bool
    {
        if (! PackContents::usesSqlite()) {
            $this->warn('Gói cơ sở dữ liệu chỉ dùng cho SQLite nên bỏ qua.');

            return true;
        }

        $pack->extract($file, $temporary);
        $database = DB::connection()->getDatabaseName();
        if (is_file($database) && filesize($database) > 0) {
            $local = PackContents::lastActivity($database);
            $packed = PackContents::lastActivity("$temporary/hoc.sqlite");
            if ($local > $packed && ! $this->option('ghi-de')) {
                $this->warn(basename($file).": giữ dữ liệu trên máy này vì mới hơn (máy: $local, gói: ".($packed ?? 'chưa học').').');

                return false;
            }
            if ($this->call('hoc:sao-luu') !== self::SUCCESS) {
                throw new RuntimeException('không sao lưu được dữ liệu đang có nên chưa thay.');
            }
        }
        PackContents::importDatabase("$temporary/hoc.sqlite");
        $this->callSilently('migrate', ['--force' => true]);
        $this->line(basename($file).': đã thay dữ liệu học');

        return true;
    }
}
