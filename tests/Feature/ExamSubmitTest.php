<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use Modules\Exam\Services\ExamPaper;
use Tests\TestCase;

/** Nộp bài đánh giá: chấm ở server, lưu lượt làm, mở đúng báo cáo của lượt đó. */
class ExamSubmitTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    private function template(string $lang = 'zh'): ExamTemplate
    {
        return ExamTemplate::where('language', $lang)->firstOrFail();
    }

    /** Đáp án đúng theo vị trí câu, đúng khoá mà server dùng để chấm. */
    private function allCorrect(ExamTemplate $template): array
    {
        return ExamPaper::questions($template)
            ->mapWithKeys(fn (array $q) => [$q['position'] => $q['exercise']->payload['answerIndex']])
            ->all();
    }

    public function test_trang_lam_bai_nhan_de_do_server_dung(): void
    {
        $template = $this->template();

        $this->get("/zh/exam/{$template->id}")->assertInertia(fn ($page) => $page
            ->component('Exam/ExamRunner')
            ->has('questions')
            ->has('questions.0.position')
            ->has('questions.0.sectionKey')
            ->has('questions.0.sectionLabel')
            ->etc());
    }

    public function test_so_cau_khong_vuot_tran_va_chia_theo_phan(): void
    {
        $questions = ExamPaper::questions($this->template());

        $this->assertLessThanOrEqual(ExamPaper::MAX_QUESTIONS, $questions->count());
        // Mỗi phần thi trong đề đều phải có câu, không để phần trống.
        $this->assertEqualsCanonicalizing(
            collect($this->template()->sections)->pluck('key')->all(),
            $questions->pluck('sectionKey')->unique()->values()->all(),
        );
    }

    public function test_dung_het_thi_diem_tuyet_doi_va_dat(): void
    {
        $template = $this->template();

        $response = $this->post("/zh/exam/{$template->id}", ['answers' => $this->allCorrect($template)]);

        $attempt = ExamAttempt::latest('id')->firstOrFail();
        $response->assertRedirect("/zh/exam/report/{$attempt->id}");

        $this->assertSame($template->total_score, $attempt->score);
        $this->assertTrue($attempt->passed);
        $this->assertSame($this->learner()->id, $attempt->user_id);
    }

    public function test_sai_het_thi_khong_dat_va_diem_bang_khong(): void
    {
        $template = $this->template();
        $answers = collect($this->allCorrect($template))->map(fn (int $i) => ($i + 1) % 4)->all();

        $this->post("/zh/exam/{$template->id}", ['answers' => $answers]);

        $attempt = ExamAttempt::latest('id')->firstOrFail();
        $this->assertSame(0, $attempt->score);
        $this->assertFalse($attempt->passed);
    }

    public function test_bao_cao_dung_tung_phan(): void
    {
        $template = $this->template();
        $this->post("/zh/exam/{$template->id}", ['answers' => $this->allCorrect($template)]);
        $attempt = ExamAttempt::latest('id')->firstOrFail();

        $this->get("/zh/exam/report/{$attempt->id}")->assertInertia(fn ($page) => $page
            ->where('attempt.id', $attempt->id)
            ->has('attempt.bySection.0.correct')
            ->has('attempt.bySection.0.total')
            ->etc());

        foreach ($attempt->by_section as $section) {
            $this->assertSame($section['correct'], $section['total']);
        }
    }

    public function test_nop_bai_bo_trong_van_luu_duoc(): void
    {
        $template = $this->template();

        $this->post("/zh/exam/{$template->id}", ['answers' => []])->assertRedirect();

        $this->assertSame(0, ExamAttempt::latest('id')->firstOrFail()->score);
    }

    public function test_dap_an_khong_hop_le_bi_tu_choi(): void
    {
        $template = $this->template();

        $this->post("/zh/exam/{$template->id}", ['answers' => [0 => 'A']])
            ->assertSessionHasErrors('answers.0');
    }

    public function test_khong_nop_duoc_de_cua_ngon_ngu_khac(): void
    {
        $template = $this->template('en');

        $this->post("/zh/exam/{$template->id}", ['answers' => []])->assertNotFound();
    }

    public function test_khong_xem_duoc_bao_cao_cua_tai_khoan_khac(): void
    {
        $template = $this->template();
        $this->post("/zh/exam/{$template->id}", ['answers' => $this->allCorrect($template)]);
        $attempt = ExamAttempt::latest('id')->firstOrFail();

        $this->actingAs($this->otherLearner())
            ->get("/zh/exam/report/{$attempt->id}")
            ->assertNotFound();
    }

    public function test_danh_sach_luot_lam_chi_cua_minh(): void
    {
        $template = $this->template();
        $this->post("/zh/exam/{$template->id}", ['answers' => $this->allCorrect($template)]);

        $this->actingAs($this->otherLearner())
            ->get('/zh/exam')->assertInertia(fn ($page) => $page
                ->where('attempts', [])
                ->etc());
    }
}
