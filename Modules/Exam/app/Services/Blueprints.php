<?php

namespace Modules\Exam\Services;

/** Chọn đúng bảng cấu trúc theo mã cấp của đề: HSK hay TOEIC. */
class Blueprints
{
    /** @return list<string> */
    public static function levels(): array
    {
        return [...HskBlueprint::levels(), ...ToeicBlueprint::levels()];
    }

    public static function isToeic(string $level): bool
    {
        return ToeicBlueprint::has($level);
    }

    public static function language(string $level): string
    {
        return self::isToeic($level) ? 'en' : 'zh';
    }

    public static function duration(string $level): int
    {
        return self::isToeic($level) ? ToeicBlueprint::duration($level) : HskBlueprint::duration($level);
    }

    /** @return list<array<string, mixed>> */
    public static function parts(string $level): array
    {
        return self::isToeic($level) ? ToeicBlueprint::parts($level) : HskBlueprint::parts($level);
    }

    /** Thư mục chứa âm thanh, tranh của một đề. Đề TOEIC có bản quyền nên để ngoài thư mục công khai. */
    public static function mediaFolder(string $level, string $slug): string
    {
        return self::isToeic($level) ? storage_path("app/private/de-thi/$slug") : public_path("de-thi/$slug");
    }
}
