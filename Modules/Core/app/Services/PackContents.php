<?php

namespace Modules\Core\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use PDO;
use RuntimeException;
use SplFileInfo;
use SQLite3;

/** Thứ gì nằm trong gói nào, và cách chép cơ sở dữ liệu SQLite ra, vào. */
class PackContents
{
    public const DATABASE = 'co-so-du-lieu.goi';

    public const DOCUMENTS = 'tai-lieu.goi';

    /** Bảng tạm của riêng từng máy, không mang đi. */
    private const LOCAL_TABLES = ['sessions', 'cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs', 'password_reset_tokens'];

    /** Cột cho biết lần học gần nhất. */
    private const ACTIVITY = [
        'review_logs' => 'reviewed_at', 'exam_attempts' => 'updated_at',
        'mock_attempts' => 'updated_at', 'quiz_attempts' => 'updated_at', 'placement_attempts' => 'updated_at',
    ];

    public static function root(): string
    {
        return config('core.pack.root');
    }

    /** @return array<string, string> tên trong gói => đường dẫn. Mỗi đề một gói để sửa đề nào chỉ gói đó đổi. */
    public static function files(string $pack): array
    {
        if ($pack === self::DOCUMENTS) {
            // Ảnh trang sách, băng nghe gốc và PDF tạo hoặc tải lại được nên không gói.
            return self::collect('nguon/toeic-2026', fn (SplFileInfo $file) => in_array(strtolower($file->getExtension()), ['json', 'txt', 'tsv'], true));
        }

        return self::collect('de-thi/'.substr($pack, strlen('de-thi-'), -strlen('.goi')));
    }

    /** @return list<string> các gói băng nghe, hình của đề có trên máy này */
    public static function mediaPacks(): array
    {
        return array_map(fn (string $folder) => 'de-thi-'.basename($folder).'.goi', File::glob(self::root().'/de-thi/*', GLOB_ONLYDIR));
    }

    public static function usesSqlite(): bool
    {
        return DB::connection()->getDriverName() === 'sqlite';
    }

    public static function exportDatabase(string $target): void
    {
        DB::statement('VACUUM INTO ?', [$target]);
        $copy = new PDO("sqlite:$target", options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $tables = $copy->query("select name from sqlite_master where type = 'table'")->fetchAll(PDO::FETCH_COLUMN);
        foreach (array_intersect(self::LOCAL_TABLES, $tables) as $table) {
            $copy->exec("delete from \"$table\"");
        }
        $copy->exec('vacuum');
    }

    /** Chép đè bằng cơ chế sao lưu của SQLite nên web đang mở cũng không làm hỏng file. */
    public static function importDatabase(string $source): void
    {
        $target = DB::connection()->getDatabaseName();
        DB::purge();
        $from = new SQLite3($source, SQLITE3_OPEN_READONLY);
        $to = new SQLite3($target);
        $to->busyTimeout(10_000);
        try {
            if (! $from->backup($to)) {
                throw new RuntimeException('Không ghi được cơ sở dữ liệu. Tắt web rồi thử lại.');
            }
        } finally {
            $from->close();
            $to->close();
        }
    }

    /** Lần học gần nhất trong một file SQLite; null là chưa học gì. */
    public static function lastActivity(string $database): ?string
    {
        $pdo = new PDO("sqlite:$database", options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $tables = $pdo->query("select name from sqlite_master where type = 'table'")->fetchAll(PDO::FETCH_COLUMN);
        $times = [];
        foreach (array_intersect_key(self::ACTIVITY, array_flip($tables)) as $table => $column) {
            $times[] = $pdo->query("select max(\"$column\") from \"$table\"")->fetchColumn();
        }

        return max([null, ...array_filter($times)]);
    }

    /** @return array<string, string> */
    private static function collect(string $folder, ?callable $only = null): array
    {
        $root = self::root();
        if (! is_dir("$root/$folder")) {
            return [];
        }
        $files = [];
        foreach (File::allFiles("$root/$folder") as $file) {
            if ($only === null || $only($file)) {
                $files["$folder/".str_replace('\\', '/', $file->getRelativePathname())] = $file->getPathname();
            }
        }

        return $files;
    }
}
