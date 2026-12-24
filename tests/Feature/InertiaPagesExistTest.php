<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Thay cho phần dò file sẵn có của Inertia, vốn không hiểu cách xếp thư mục theo module.
 * Mọi tên trang mà controller trả về đều phải có file thật trong module tương ứng.
 */
class InertiaPagesExistTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    public function test_moi_trang_inertia_deu_co_file_trong_module(): void
    {
        $template = \Modules\Exam\Models\ExamTemplate::where('language', 'zh')->firstOrFail();
        $attempt = \Modules\Exam\Models\ExamAttempt::where('language', 'zh')->firstOrFail();

        // Thi thử: lượt đang làm mở được phòng thi, lượt đã nộp mở được kết quả.
        $mockExam = \Modules\Exam\Models\MockExam::firstOrFail();
        [$running, $finished] = collect([null, now()])->map(fn ($finishedAt) => \Modules\Exam\Models\MockAttempt::create([
            'user_id' => $this->learner()->id, 'mock_exam_id' => $mockExam->id, 'language' => 'zh',
            'content' => $mockExam->content, 'answers' => [], 'self_scores' => [],
            'scores' => ['listening' => 0, 'reading' => 0, 'writing' => 0], 'total' => 0, 'passed' => false,
            'started_at' => now(), 'expires_at' => now()->addHour(), 'finished_at' => $finishedAt,
        ])->id)->all();

        // Bài luyện TOEIC cũng có hai trang như vậy.
        [$quizRunning, $quizFinished] = collect([null, now()])->map(fn ($finishedAt) => \Modules\Exam\Models\QuizAttempt::create([
            'user_id' => $this->learner()->id, 'language' => 'zh', 'content' => $mockExam->content, 'question_keys' => [],
            'answers' => [], 'correct' => 0, 'total' => 1, 'finished_at' => $finishedAt,
        ])->id)->all();

        $paths = collect(Route::getRoutes()->getRoutes())
            // Chỉ trang xem được; route gửi dữ liệu (PATCH) không trả trang Inertia.
            ->filter(fn ($route) => in_array('GET', $route->methods(), true))
            ->map(fn ($route) => $route->uri())
            // Hai đường dẫn này trả file (hình của đề, bản ghi âm), kiểm ở ToeicTest.
            ->reject(fn (string $uri) => str_contains($uri, 'mock/media/') || str_contains($uri, '/recordings/'))
            // Trang đăng nhập chỉ mở khi chưa đăng nhập, kiểm riêng ở LanguageRoutingTest.
            ->filter(fn (string $uri) => str_starts_with($uri, '{lang}/'))
            ->map(fn (string $uri) => '/'.str_replace(
                ['{lang}', '{template}', '{attempt}', '{mockAttempt}/report', '{mockAttempt}', '{quizAttempt}/report', '{quizAttempt}'],
                ['zh', (string) $template->id, (string) $attempt->id, "$finished/report", (string) $running, "$quizFinished/report", (string) $quizRunning],
                $uri,
            ))
            ->unique();

        $this->assertGreaterThan(10, $paths->count(), 'Phải có ít nhất 10 trang để kiểm.');

        foreach ($paths as $path) {
            $component = $this->get($path)->assertOk()->viewData('page')['component'];

            [$module, $page] = explode('/', $component, 2);
            $file = base_path("Modules/$module/resources/js/pages/$page.tsx");

            $this->assertFileExists($file, "Trang Inertia [$component] ở $path không có file.");
        }
    }
}
