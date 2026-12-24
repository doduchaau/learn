<?php

namespace Modules\Exam\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Models\ToeicLesson;
use Modules\Exam\Services\LessonFile;

/** Nhập lời giải từng câu TOEIC. File nào có lỗi thì báo hết lỗi và không ghi gì từ file đó. */
class NhapGiaiThich extends Command
{
    protected $signature = 'hoc:nhap-giai-thich
        {file?* : File lời giải .txt, bỏ trống thì nhập mọi file trong nguon/toeic-2026/giai-thich}
        {--thu : Chỉ kiểm tra, không ghi}';

    protected $description = 'Nhập lời giải (dịch, ngữ pháp, từ vựng) cho các câu trong đề TOEIC đã nhập';

    public function handle(): int
    {
        $files = $this->argument('file') ?: glob(storage_path('app/private/nguon/toeic-2026/giai-thich/*.txt'));
        if ($files === []) {
            $this->error('Không có file lời giải nào.');

            return self::FAILURE;
        }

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

        ['lessons' => $lessons, 'errors' => $errors] = LessonFile::parse(file_get_contents($file));
        $exams = MockExam::whereIn('slug', array_keys($lessons))->get()->keyBy('slug');
        foreach ($lessons as $slug => $rows) {
            $found = $exams->has($slug) ? LessonFile::check($rows, $exams[$slug]->content) : ['chưa nhập đề này.'];
            array_push($errors, ...array_map(fn (string $error) => "$slug, $error", $found));
        }
        if ($errors !== []) {
            $this->error("$file: ".count($errors).' lỗi, chưa nhập.');
            array_map(fn (string $error) => $this->line("  - $error"), $errors);

            return false;
        }

        $count = array_sum(array_map(count(...), $lessons));
        if (! $this->option('thu')) {
            DB::transaction(function () use ($lessons, $exams) {
                foreach ($lessons as $slug => $rows) {
                    foreach ($rows as $no => $row) {
                        ToeicLesson::updateOrCreate(
                            ['mock_exam_id' => $exams[$slug]->id, 'no' => $no],
                            ['body' => array_diff_key($row, ['answer' => 1])],
                        );
                    }
                }
            });
        }
        $this->info(basename($file).": $count câu".($this->option('thu') ? ' hợp lệ.' : ' đã nhập.'));

        return true;
    }
}
