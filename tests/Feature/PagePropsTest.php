<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Modules\Content\Models\Word;
use Tests\TestCase;

/** Mỗi trang phải nhận đủ dữ liệu thật từ Laravel, không còn dựa vào dữ liệu mẫu bên React. */
class PagePropsTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    public function test_trang_hom_nay_co_tien_do_ca_hai_ngon_ngu(): void
    {
        $this->get('/zh/today')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Core/Today')
            ->has('progress.zh', fn (AssertableInertia $p) => $p
                ->where('language', 'zh')
                ->has('dueCount')->has('newAvailable')->has('learnedWords')
                ->has('totalWords')->has('streakDays')->has('retention')
                ->has('minutesToday')->has('mistakeCount')
                ->etc())
            ->has('progress.en')
            ->has('levels', 6));
    }

    public function test_trang_tu_vung_tra_ve_tu_cua_dung_ngon_ngu(): void
    {
        $this->get('/zh/vocabulary')->assertInertia(fn (AssertableInertia $page) => $page
            ->has('words', 10)
            ->has('levels', 6)
            ->where('words.0.language', 'zh'));

        $this->get('/en/vocabulary')->assertInertia(fn (AssertableInertia $page) => $page
            ->has('words', 10)
            ->where('words.0.language', 'en'));
    }

    public function test_trang_duyet_nghia_xep_tu_chua_duyet_len_truoc(): void
    {
        $this->get('/zh/curate')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Content/Curate')
            ->where('words.0.reviewedAt', null));
    }

    public function test_phien_hoc_tra_ve_the_den_han_kem_tu(): void
    {
        $this->get('/zh/review')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Review/Review')
            ->has('dueCards')
            ->has('newCards')
            ->has('words')
            ->has('exercises')
            ->has('mistakes'));
    }

    public function test_bai_tap_tra_ve_payload_co_san_loai_bai(): void
    {
        $this->get('/zh/practice')->assertInertia(fn (AssertableInertia $page) => $page
            ->has('exercises')
            ->has('exercises.0.payload.type'));
    }

    public function test_thong_ke_tra_ve_dung_14_ngay(): void
    {
        $this->get('/zh/stats')->assertInertia(fn (AssertableInertia $page) => $page
            ->has('stats', 14)
            ->has('stats.0.date')
            ->has('stats.0.reviewCount')
            ->has('progress.zh')
            ->has('progress.en'));
    }

    public function test_de_thu_va_bao_cao_diem_doc_tu_co_so_du_lieu(): void
    {
        $template = \Modules\Exam\Models\ExamTemplate::where('language', 'zh')->firstOrFail();
        $this->get("/zh/exam/{$template->id}")->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Exam/ExamRunner')
            ->where('template.id', $template->id)
            ->has('questions'));

        $attempt = \Modules\Exam\Models\ExamAttempt::where('language', 'zh')->firstOrFail();
        $this->get("/zh/exam/report/{$attempt->id}")->assertInertia(fn (AssertableInertia $page) => $page
            ->where('attempt.id', $attempt->id)
            ->has('attempt.bySection'));
    }

    public function test_khong_lay_duoc_de_cua_ngon_ngu_khac(): void
    {
        $template = \Modules\Exam\Models\ExamTemplate::where('language', 'en')->firstOrFail();
        $this->get("/zh/exam/{$template->id}")->assertNotFound();
    }

    public function test_so_the_den_han_cua_ca_hai_ngon_ngu_duoc_chia_se_xuong_header(): void
    {
        $this->get('/zh/today')->assertInertia(fn (AssertableInertia $page) => $page
            ->has('dueCounts.zh')
            ->has('dueCounts.en'));
    }

    public function test_duyet_nghia_luu_vao_co_so_du_lieu(): void
    {
        $word = Word::language('zh')->unreviewed()->firstOrFail();

        $this->patch("/zh/curate/{$word->id}", [
            'meaningVi' => 'học, học tập',
            'reviewed' => true,
        ])->assertRedirect();

        $word->refresh();
        $this->assertSame('học, học tập', $word->meaning_vi);
        $this->assertNotNull($word->reviewed_at);
    }

    public function test_bo_duyet_xoa_ngay_da_duyet(): void
    {
        $word = Word::language('zh')->whereNotNull('reviewed_at')->firstOrFail();

        $this->patch("/zh/curate/{$word->id}", [
            'meaningVi' => $word->meaning_vi,
            'reviewed' => false,
        ])->assertRedirect();

        $this->assertNull($word->refresh()->reviewed_at);
    }

    public function test_duyet_nghia_doi_hoi_du_lieu_hop_le(): void
    {
        $word = Word::language('zh')->firstOrFail();

        $this->patch("/zh/curate/{$word->id}", ['reviewed' => true])
            ->assertSessionHasErrors('meaningVi');
    }

    public function test_khong_duyet_duoc_tu_cua_ngon_ngu_khac(): void
    {
        $word = Word::language('en')->firstOrFail();

        $this->patch("/zh/curate/{$word->id}", ['meaningVi' => 'sai chỗ', 'reviewed' => true])
            ->assertNotFound();
    }
}
