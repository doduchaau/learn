<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Content\Models\Exercise;
use Modules\Core\Models\UserSetting;
use Modules\Practice\Models\Mistake;
use Tests\TestCase;

/** Lưu cài đặt, và bài tập làm sai tự vào sổ lỗi sai. */
class SettingsAndMistakesTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    private function settingsPayload(array $override = []): array
    {
        return [
            'newPerDay' => ['zh' => 15, 'en' => 5],
            'reviewCap' => ['zh' => 200, 'en' => 80],
            'masteryThreshold' => 85,
            'examThreshold' => 75,
            'ttsEnabled' => false,
            'showPinyinFirst' => true,
            'theme' => 'dark',
            ...$override,
        ];
    }

    public function test_luu_cai_dat(): void
    {
        $this->patch('/zh/settings', $this->settingsPayload())->assertRedirect();

        $settings = UserSetting::where('user_id', $this->learner()->id)->firstOrFail();
        $this->assertEquals(['zh' => 15, 'en' => 5], $settings->new_per_day);
        $this->assertEquals(['zh' => 200, 'en' => 80], $settings->review_cap);
        $this->assertSame(85, $settings->mastery_threshold);
        $this->assertFalse($settings->tts_enabled);
        $this->assertTrue($settings->show_pinyin_first);
        $this->assertSame('dark', $settings->theme);
    }

    public function test_cai_dat_moi_hien_lai_dung_tren_trang(): void
    {
        $this->patch('/zh/settings', $this->settingsPayload());

        $this->get('/zh/settings')->assertInertia(fn ($page) => $page
            ->where('settings.newPerDay.zh', 15)
            ->where('settings.theme', 'dark')
            ->etc());
    }

    public function test_so_tu_moi_moi_ngay_gioi_han_so_the_moi_hien_ra(): void
    {
        $this->patch('/zh/settings', $this->settingsPayload(['newPerDay' => ['zh' => 1, 'en' => 10]]));

        $this->get('/zh/today')->assertInertia(fn ($page) => $page
            ->where('progress.zh.newAvailable', 1)
            ->etc());
    }

    public function test_cai_dat_sai_bi_tu_choi(): void
    {
        $this->patch('/zh/settings', $this->settingsPayload(['theme' => 'cam']))
            ->assertSessionHasErrors('theme');

        $this->patch('/zh/settings', $this->settingsPayload(['masteryThreshold' => 10]))
            ->assertSessionHasErrors('masteryThreshold');

        $this->patch('/zh/settings', $this->settingsPayload(['newPerDay' => ['zh' => 10]]))
            ->assertSessionHasErrors('newPerDay.en');
    }

    public function test_moi_tai_khoan_mot_bo_cai_dat_rieng(): void
    {
        $this->patch('/zh/settings', $this->settingsPayload());

        $this->actingAs($this->otherLearner())
            ->get('/zh/settings')->assertInertia(fn ($page) => $page
                ->where('settings.newPerDay.zh', 10)
                ->etc());
    }

    public function test_lam_sai_mot_cau_thi_cau_do_vao_so_loi_sai(): void
    {
        $exercise = Exercise::language('zh')->where('type', 'multiple_choice')->firstOrFail();

        $this->post("/zh/practice/{$exercise->id}/wrong", ['yourAnswer' => 'chọn nhầm B'])
            ->assertRedirect();

        $mistake = Mistake::where('exercise_id', $exercise->id)
            ->where('user_id', $this->learner()->id)->firstOrFail();

        // Câu hỏi và đáp án đúng do server đọc từ bài tập, không tin trình duyệt.
        $this->assertSame($exercise->payload['prompt'], $mistake->prompt);
        $this->assertSame($exercise->payload['options'][$exercise->payload['answerIndex']], $mistake->correct_answer);
        $this->assertSame('chọn nhầm B', $mistake->your_answer);
        $this->assertSame(0, $mistake->correct_streak);
    }

    public function test_sai_lai_cau_cu_thi_chuoi_dung_ve_khong_va_khong_tao_dong_moi(): void
    {
        $exercise = Exercise::language('zh')->where('type', 'multiple_choice')->firstOrFail();
        $this->post("/zh/practice/{$exercise->id}/wrong", []);

        $mistake = Mistake::where('exercise_id', $exercise->id)
            ->where('user_id', $this->learner()->id)->firstOrFail();
        $mistake->update(['correct_streak' => 2]);

        $this->post("/zh/practice/{$exercise->id}/wrong", []);

        $this->assertSame(1, Mistake::where('exercise_id', $exercise->id)
            ->where('user_id', $this->learner()->id)->count());
        $this->assertSame(0, $mistake->refresh()->correct_streak);
    }

    public function test_cau_moi_vao_so_hien_ngay_o_trang_so_loi_sai(): void
    {
        $exercise = Exercise::language('zh')->where('type', 'fill_blank')->firstOrFail();

        $this->post("/zh/practice/{$exercise->id}/wrong", []);

        $this->get('/zh/mistakes')->assertInertia(fn ($page) => $page
            ->where('mistakes', fn ($rows) => collect($rows)->contains('exerciseId', $exercise->id))
            ->etc());
    }

    public function test_khong_bao_sai_duoc_bai_tap_cua_ngon_ngu_khac(): void
    {
        $exercise = Exercise::language('en')->firstOrFail();

        $this->post("/zh/practice/{$exercise->id}/wrong", [])->assertNotFound();
    }
}
