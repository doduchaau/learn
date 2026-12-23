<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use PHPUnit\Framework\Attributes\DataProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Điều hướng theo ngôn ngữ — phần việc mà bản React cũ tự lo, nay Laravel giữ.
 */
class LanguageRoutingTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    public function test_duong_dan_goc_chuyen_ve_ngon_ngu_mac_dinh(): void
    {
        $this->get('/')->assertRedirect('/zh/today');
    }

    public function test_mo_trang_hom_nay_cua_tieng_trung(): void
    {
        $this->get('/zh/today')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Core/Today')
                ->where('lang', 'zh'));
    }

    public function test_mo_trang_hom_nay_cua_tieng_anh(): void
    {
        $this->get('/en/today')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('lang', 'en'));
    }

    public function test_doan_ngon_ngu_la_thi_nan_ve_mac_dinh_giu_nguyen_trang(): void
    {
        $this->get('/fr/review')->assertRedirect('/zh/review');
        $this->get('/fr/today')->assertRedirect('/zh/today');
    }

    public function test_duong_dan_khong_ton_tai_tra_ve_404(): void
    {
        $this->get('/zh/khong-co-trang-nay')->assertNotFound();
    }

    #[DataProvider('trangTungModule')]
    public function test_moi_trang_cua_module_mo_duoc_o_ca_hai_ngon_ngu(string $path, string $component): void
    {
        foreach (['zh', 'en'] as $lang) {
            $this->get("/$lang/$path")
                ->assertOk()
                ->assertInertia(fn (AssertableInertia $page) => $page
                    ->component($component)
                    ->where('lang', $lang));
        }
    }

    public static function trangTungModule(): array
    {
        return [
            'hôm nay' => ['today', 'Core/Today'],
            'cài đặt' => ['settings', 'Core/Settings'],
            'kiểm tra đầu vào' => ['placement', 'Core/Placement'],
            'nguồn dữ liệu' => ['sources', 'Core/Sources'],
            'từ mới' => ['learn', 'Content/Learn'],
            'từ vựng' => ['vocabulary', 'Content/Vocabulary'],
            'ngữ pháp' => ['grammar', 'Content/Grammar'],
            'duyệt nghĩa' => ['curate', 'Content/Curate'],
            'bài tập' => ['practice', 'Practice/Practice'],
            'sổ lỗi sai' => ['mistakes', 'Practice/Mistakes'],
            'phiên học' => ['review', 'Review/Review'],
            'ôn thi' => ['exam', 'Exam/Exam'],
            'thi thử' => ['mock', 'Exam/MockExams'],
            'thống kê' => ['stats', 'Stats/Stats'],
        ];
    }

    public function test_lam_de_va_bao_cao_diem_nhan_dung_tham_so(): void
    {
        $template = ExamTemplate::where('language', 'zh')->firstOrFail();
        $attempt = ExamAttempt::where('language', 'zh')->firstOrFail();

        $this->get("/zh/exam/{$template->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Exam/ExamRunner')
                ->where('template.id', $template->id));

        $this->get("/zh/exam/report/{$attempt->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Exam/ExamReport')
                ->where('attempt.id', $attempt->id));
    }

    public function test_trang_dang_nhap_khong_co_doan_ngon_ngu(): void
    {
        auth()->logout();

        $this->get('/login')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Core/Login'));
    }
}
