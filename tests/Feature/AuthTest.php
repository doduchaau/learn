<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;
use Tests\TestCase;

/** Đăng nhập, đăng xuất, đổi mật khẩu — web riêng cho hai người, không có đăng ký. */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    public function test_chua_dang_nhap_thi_moi_trang_hoc_deu_doi_dang_nhap(): void
    {
        foreach (['/zh/today', '/en/review', '/zh/vocabulary', '/zh/settings', '/zh/curate'] as $path) {
            $this->get($path)->assertRedirect('/login');
        }
    }

    public function test_dang_nhap_dung_mat_khau_thi_vao_duoc(): void
    {
        $this->post('/login', [
            'email' => CoreDatabaseSeeder::DEMO_EMAIL,
            'password' => CoreDatabaseSeeder::DEMO_PASSWORD,
        ])->assertRedirect('/');

        $this->assertAuthenticatedAs($this->learner());
        $this->get('/zh/today')->assertOk();
    }

    public function test_sai_mat_khau_thi_bao_loi_chung_khong_lo_email_nao_co_that(): void
    {
        $this->post('/login', [
            'email' => CoreDatabaseSeeder::DEMO_EMAIL,
            'password' => 'sai-mat-khau',
        ])->assertSessionHasErrors(['email' => 'Email hoặc mật khẩu không đúng.']);

        $this->post('/login', [
            'email' => 'khongcotaikhoan@example.test',
            'password' => 'sai-mat-khau',
        ])->assertSessionHasErrors(['email' => 'Email hoặc mật khẩu không đúng.']);

        $this->assertGuest();
    }

    public function test_chan_do_mat_khau_sau_nam_lan_moi_phut(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => 'ai@example.test', 'password' => 'sai']);
        }

        $this->post('/login', ['email' => 'ai@example.test', 'password' => 'sai'])
            ->assertStatus(429);
    }

    public function test_dang_xuat_thi_quay_ve_trang_dang_nhap(): void
    {
        $this->asLearner()->post('/logout')->assertRedirect('/login');

        $this->assertGuest();
    }

    public function test_doi_mat_khau(): void
    {
        $this->asLearner()->patch('/zh/password', [
            'current' => CoreDatabaseSeeder::DEMO_PASSWORD,
            'password' => 'matkhaumoi123',
            'password_confirmation' => 'matkhaumoi123',
        ])->assertRedirect();

        $this->assertTrue(Hash::check('matkhaumoi123', $this->learner()->refresh()->password));
    }

    public function test_doi_mat_khau_phai_dung_mat_khau_hien_tai(): void
    {
        $this->asLearner()->patch('/zh/password', [
            'current' => 'nho-nham',
            'password' => 'matkhaumoi123',
            'password_confirmation' => 'matkhaumoi123',
        ])->assertSessionHasErrors('current');

        $this->assertTrue(Hash::check(CoreDatabaseSeeder::DEMO_PASSWORD, $this->learner()->refresh()->password));
    }

    public function test_lenh_tao_tai_khoan(): void
    {
        $this->artisan('hoc:nguoi-dung', [
            'email' => 'nguoimoi@example.test',
            '--name' => 'Người mới',
            '--password' => 'matkhau123',
        ])->assertSuccessful();

        $user = \App\Models\User::where('email', 'nguoimoi@example.test')->firstOrFail();
        $this->assertSame('Người mới', $user->name);
        $this->assertTrue(Hash::check('matkhau123', $user->password));
        // Có tài khoản là có cài đặt mặc định, không phải tạo tay.
        $this->assertNotNull($user->id);
        $this->assertDatabaseHas('user_settings', ['user_id' => $user->id]);
    }

    public function test_lenh_tao_tai_khoan_tu_choi_mat_khau_qua_ngan(): void
    {
        $this->artisan('hoc:nguoi-dung', [
            'email' => 'yeu@example.test',
            '--name' => 'Mật khẩu yếu',
            '--password' => '123',
        ])->assertFailed();

        $this->assertDatabaseMissing('users', ['email' => 'yeu@example.test']);
    }

    public function test_hai_tai_khoan_khong_thay_du_lieu_cua_nhau(): void
    {
        $this->actingAs($this->learner());
        $minePage = $this->get('/zh/review');
        $mine = $minePage->viewData('page')['props']['dueCards'];
        $this->assertNotEmpty($mine);

        $this->actingAs($this->otherLearner());
        $theirs = $this->get('/zh/review')->viewData('page')['props']['dueCards'];

        // Người thứ hai chưa học gì: không thẻ, không lỗi sai, chuỗi ngày bằng 0.
        $this->assertSame([], $theirs);
        $this->get('/zh/today')->assertInertia(fn ($page) => $page
            ->where('progress.zh.streakDays', 0)
            ->where('progress.zh.mistakeCount', 0)
            ->etc());
    }

    public function test_khong_cham_duoc_the_cua_tai_khoan_khac(): void
    {
        $card = \Modules\Review\Models\Card::where('user_id', $this->learner()->id)->firstOrFail();

        $this->actingAs($this->otherLearner())
            ->post("/zh/review/{$card->id}", [
                'rating' => 'good',
                'state' => 'review',
                'stability' => 10,
                'difficulty' => 5,
                'reps' => 1,
                'lapses' => 0,
                'dueAt' => now()->addDays(10)->toIso8601String(),
            ])
            ->assertNotFound();
    }
}
