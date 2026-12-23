<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Core\Models\PlacementAttempt;
use Modules\Core\Services\Placement;
use Tests\TestCase;

/** Bài kiểm tra đầu vào đặt trình độ cho từng tài khoản (B6). */
class PlacementTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    /** Đáp án đúng của cả bộ đề, theo id câu hỏi. */
    private function allCorrect(string $lang): array
    {
        return Placement::questions($lang)
            ->mapWithKeys(fn ($e) => [$e->id => $e->payload['answerIndex']])
            ->all();
    }

    public function test_trang_tra_ve_dung_hai_muoi_cau(): void
    {
        $this->get('/zh/placement')->assertInertia(fn ($page) => $page
            ->component('Core/Placement')
            ->has('questions', 20)
            ->has('levels', 6)
            ->where('attempt', null)
            ->where('chosenLevelId', null)
            ->etc());
    }

    public function test_lam_dung_het_thi_duoc_xep_cap_cao_nhat_co_cau_hoi(): void
    {
        $this->post('/zh/placement', ['answers' => $this->allCorrect('zh')])->assertRedirect();

        $attempt = PlacementAttempt::forUser($this->learner()->id, 'zh')->latest('id')->firstOrFail();
        $this->assertSame(20, $attempt->correct);
        $this->assertSame(20, $attempt->total);
        $this->assertNotNull($attempt->level_id);

        // Cấp vừa xếp phải ghi vào hồ sơ, để trang Hôm nay đọc được.
        $settings = \Modules\Core\Models\UserSetting::where('user_id', $this->learner()->id)->firstOrFail();
        $this->assertSame($attempt->level_id, $settings->level_ids['zh']);
    }

    /** Đoán trúng cấp cao mà hụt cấp dưới thì không được nhảy cóc. */
    public function test_hut_mot_cap_thi_dung_o_cap_duoi_no(): void
    {
        $levels = Level::where('language', 'zh')->orderBy('order')->get();
        foreach ($levels as $level) {
            for ($i = 0; $i < 6; $i++) {
                Exercise::create(['language' => 'zh', 'level_id' => $level->id, 'type' => 'multiple_choice', 'key' => "mc:{$level->id}00{$i}",
                    'payload' => ['prompt' => "từ {$i}", 'options' => ['a', 'b', 'c', 'd'], 'answerIndex' => 1]]);
            }
        }

        $questions = Placement::questions('zh');
        $this->assertSame([5, 5, 5, 5, 5, 5], $questions->countBy('level_id')->values()->all());

        // Đúng hết trừ HSK 3.
        $answers = $questions->mapWithKeys(fn ($q) => [
            $q->id => $q->level_id === $levels[2]->id ? null : $q->payload['answerIndex'],
        ])->all();
        $this->post('/zh/placement', ['answers' => $answers])->assertRedirect();

        $this->assertSame($levels[1]->id, PlacementAttempt::forUser($this->learner()->id, 'zh')->latest('id')->firstOrFail()->level_id);
    }

    public function test_sai_het_thi_xep_vao_cap_thap_nhat(): void
    {
        $answers = Placement::questions('zh')
            ->mapWithKeys(fn ($e) => [$e->id => ($e->payload['answerIndex'] + 1) % 4])
            ->all();

        $this->post('/zh/placement', ['answers' => $answers])->assertRedirect();

        $lowest = Level::where('language', 'zh')->orderBy('order')->firstOrFail();
        $this->assertSame(
            $lowest->id,
            PlacementAttempt::forUser($this->learner()->id, 'zh')->latest('id')->firstOrFail()->level_id,
        );
    }

    public function test_bo_trong_cau_van_nop_duoc_va_tinh_la_sai(): void
    {
        $answers = Placement::questions('zh')->mapWithKeys(fn ($e) => [$e->id => null])->all();

        $this->post('/zh/placement', ['answers' => $answers])->assertRedirect();

        $this->assertSame(0, PlacementAttempt::forUser($this->learner()->id, 'zh')->latest('id')->firstOrFail()->correct);
    }

    public function test_dap_an_khong_hop_le_bi_tu_choi(): void
    {
        $this->post('/zh/placement', ['answers' => [1 => 'chon-bua']])
            ->assertSessionHasErrors('answers.1');

        $this->post('/zh/placement', ['answers' => []])
            ->assertSessionHasErrors('answers');
    }

    public function test_tu_chon_cap_thi_ghi_thang_vao_ho_so(): void
    {
        $level = Level::where('language', 'zh')->orderBy('order')->skip(2)->firstOrFail();

        $this->patch('/zh/placement/level', ['levelId' => $level->id])->assertRedirect();

        $this->get('/zh/placement')->assertInertia(fn ($page) => $page
            ->where('chosenLevelId', $level->id)
            ->etc());
    }

    public function test_khong_chon_duoc_cap_cua_ngon_ngu_khac(): void
    {
        $level = Level::where('language', 'en')->firstOrFail();

        $this->patch('/zh/placement/level', ['levelId' => $level->id])->assertNotFound();
    }

    public function test_trang_hom_nay_doc_cap_tu_ho_so(): void
    {
        $level = Level::where('language', 'zh')->orderBy('order')->skip(3)->firstOrFail();
        $this->patch('/zh/placement/level', ['levelId' => $level->id]);

        $this->get('/zh/today')->assertInertia(fn ($page) => $page
            ->where('progress.zh.currentLevelCode', $level->code)
            ->where('progress.zh.totalWords', $level->vocab_total)
            ->etc());
    }

    public function test_moi_tai_khoan_mot_trinh_do_rieng(): void
    {
        $zh2 = Level::where('language', 'zh')->orderBy('order')->skip(1)->firstOrFail();
        $zh5 = Level::where('language', 'zh')->orderBy('order')->skip(4)->firstOrFail();

        $this->patch('/zh/placement/level', ['levelId' => $zh2->id]);

        $this->actingAs($this->otherLearner())
            ->patch('/zh/placement/level', ['levelId' => $zh5->id]);

        $this->get('/zh/today')->assertInertia(fn ($page) => $page
            ->where('progress.zh.currentLevelCode', $zh5->code)->etc());

        $this->actingAs($this->learner())
            ->get('/zh/today')->assertInertia(fn ($page) => $page
                ->where('progress.zh.currentLevelCode', $zh2->code)->etc());
    }

    public function test_lam_lai_van_giu_lich_su_cac_luot_truoc(): void
    {
        $this->post('/zh/placement', ['answers' => $this->allCorrect('zh')]);
        $this->post('/zh/placement', ['answers' => $this->allCorrect('zh')]);

        $this->assertSame(2, PlacementAttempt::forUser($this->learner()->id, 'zh')->count());
    }
}
