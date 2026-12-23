<?php

namespace Modules\Practice\Console;

use Illuminate\Console\Command;
use Modules\Exam\Services\ExamPaper;
use Modules\Practice\Services\ExerciseBuilder;

/** Chạy sau `hoc:nhap-tu`. Chạy lại lúc nào cũng được, sổ lỗi sai không mất gì. */
class SinhBaiTap extends Command
{
    protected $signature = 'hoc:sinh-bai-tap';

    protected $description = 'Sinh bài tập và bài cuối cấp từ từ vựng, câu ví dụ đang có';

    public function handle(): int
    {
        foreach (['zh', 'en'] as $language) {
            $this->info("{$language}: ".(new ExerciseBuilder($language))->buildAll().' bài tập.');
            ExamPaper::ensureFinals($language);
        }

        return self::SUCCESS;
    }
}
