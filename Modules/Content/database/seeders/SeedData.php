<?php

namespace Modules\Content\Database\Seeders;

use RuntimeException;

/** Đọc bộ dữ liệu khởi đầu dùng chung cho các seeder của mọi module. */
class SeedData
{
    private static ?array $cache = null;

    public static function read(): array
    {
        if (self::$cache !== null) {
            return self::$cache;
        }

        $path = __DIR__.'/data/seed.json';
        if (! is_file($path)) {
            throw new RuntimeException("Thiếu file dữ liệu khởi đầu: $path");
        }

        $decoded = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        return self::$cache = $decoded;
    }
}
