<?php

namespace Modules\Core\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;

/** Sao lưu cả cơ sở dữ liệu ra một file nén, giữ lại các bản gần nhất. Chạy tự động mỗi đêm. */
class SaoLuu extends Command
{
    protected $signature = 'hoc:sao-luu';

    protected $description = 'Sao lưu cơ sở dữ liệu ra file nén và dọn các bản cũ';

    public function handle(): int
    {
        $directory = config('core.backup.path');
        $driver = DB::connection()->getDriverName();
        $name = 'hoc-'.now()->format('Y-m-d-His').($driver === 'sqlite' ? '.sqlite' : '.sql').'.gz';
        $raw = "{$directory}/{$name}.tam";

        try {
            File::ensureDirectoryExists($directory);
            match ($driver) {
                'sqlite' => DB::statement('VACUUM INTO ?', [$raw]),
                'mysql', 'mariadb' => $this->dumpMysql($raw),
                default => throw new RuntimeException("Chưa hỗ trợ sao lưu {$driver}."),
            };
            $this->compress($raw, "{$directory}/{$name}");
            $this->prune($directory);

            if ($copyTo = config('core.backup.copy_to')) {
                File::ensureDirectoryExists($copyTo);
                if (! File::copy("{$directory}/{$name}", "{$copyTo}/{$name}")) {
                    throw new RuntimeException("Không chép được bản sao lưu sang {$copyTo}.");
                }
                $this->prune($copyTo);
            }
        } catch (\Throwable $e) {
            report($e);
            $this->error("Sao lưu hỏng: {$e->getMessage()}");

            return self::FAILURE;
        } finally {
            File::delete($raw);
        }

        $this->info("Đã sao lưu {$directory}/{$name}");

        return self::SUCCESS;
    }

    private function dumpMysql(string $target): void
    {
        $db = DB::connection()->getConfig();
        $extra = preg_split('/\s+/', config('core.backup.mysqldump_options'), flags: PREG_SPLIT_NO_EMPTY);

        // Mật khẩu đi qua biến môi trường, không để lộ trong danh sách tiến trình.
        $result = Process::timeout(600)->env(['MYSQL_PWD' => (string) $db['password']])->run([
            config('core.backup.mysqldump'),
            "--host={$db['host']}", "--port={$db['port']}", "--user={$db['username']}",
            '--single-transaction', '--no-tablespaces', '--default-character-set=utf8mb4',
            ...$extra,
            "--result-file={$target}", $db['database'],
        ]);

        if ($result->failed()) {
            throw new RuntimeException(trim($result->errorOutput()) ?: 'mysqldump không chạy được.');
        }
    }

    private function compress(string $from, string $to): void
    {
        $input = fopen($from, 'rb');
        $output = gzopen($to, 'wb6');
        if (! $input || ! $output) {
            throw new RuntimeException("Không ghi được {$to}.");
        }

        while (! feof($input)) {
            $chunk = fread($input, 1 << 20);
            if (gzwrite($output, $chunk) !== strlen($chunk)) {
                File::delete($to);
                throw new RuntimeException("Ghi {$to} dở dang, có thể ổ đĩa đã đầy.");
            }
        }
        fclose($input);
        gzclose($output);
    }

    /** Tên file có ngày giờ nên xếp theo tên là xếp theo thời gian. */
    private function prune(string $directory): void
    {
        $old = collect(File::glob("{$directory}/hoc-*.gz"))->sortDesc()->values()
            ->slice(max(1, config('core.backup.keep')));

        File::delete($old->all());
    }
}
