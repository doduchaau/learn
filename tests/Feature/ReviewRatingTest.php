<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Practice\Models\Mistake;
use Modules\Review\Models\Card;
use Modules\Review\Models\ReviewLog;
use Tests\TestCase;

/** Chấm thẻ và chữa lỗi sai phải ghi được xuống cơ sở dữ liệu. */
class ReviewRatingTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
    }

    private function payload(array $override = []): array
    {
        return [
            'rating' => 'good',
            'state' => 'review',
            'stability' => 12.5,
            'difficulty' => 5.2,
            'reps' => 4,
            'lapses' => 1,
            'dueAt' => now()->addDays(12)->toIso8601String(),
            'durationMs' => 4200,
            ...$override,
        ];
    }

    public function test_cham_the_luu_trang_thai_moi_va_ghi_lich_su(): void
    {
        $card = Card::where('language', 'zh')->firstOrFail();
        $logsBefore = ReviewLog::where('card_id', $card->id)->count();

        $this->post("/zh/review/{$card->id}", $this->payload())->assertRedirect();

        $card->refresh();
        $this->assertSame('review', $card->state);
        $this->assertEqualsWithDelta(12.5, $card->stability, 0.001);
        $this->assertSame(4, $card->reps);
        $this->assertTrue($card->due_at->isFuture());

        $this->assertSame($logsBefore + 1, ReviewLog::where('card_id', $card->id)->count());
        $this->assertSame('good', ReviewLog::where('card_id', $card->id)->latest('id')->first()->rating);
    }

    public function test_cham_the_doi_hoi_gia_tri_hop_le(): void
    {
        $card = Card::where('language', 'zh')->firstOrFail();

        $this->post("/zh/review/{$card->id}", $this->payload(['rating' => 'tuyet-voi']))
            ->assertSessionHasErrors('rating');

        $this->post("/zh/review/{$card->id}", $this->payload(['difficulty' => 99]))
            ->assertSessionHasErrors('difficulty');

        $this->post("/zh/review/{$card->id}", $this->payload(['dueAt' => 'hôm nào đó']))
            ->assertSessionHasErrors('dueAt');
    }

    public function test_khong_cham_duoc_the_cua_ngon_ngu_khac(): void
    {
        $card = Card::where('language', 'en')->firstOrFail();

        $this->post("/zh/review/{$card->id}", $this->payload())->assertNotFound();
    }

    public function test_so_the_den_han_giam_sau_khi_cham(): void
    {
        $card = Card::where('language', 'zh')->due()->firstOrFail();
        $before = Card::where('language', 'zh')->due()->count();

        $this->post("/zh/review/{$card->id}", $this->payload());

        $this->assertSame($before - 1, Card::where('language', 'zh')->due()->count());
    }

    public function test_chua_loi_sai_dung_thi_cong_chuoi(): void
    {
        $mistake = Mistake::where('language', 'zh')->where('correct_streak', '<', 2)->firstOrFail();
        $before = $mistake->correct_streak;

        $this->patch("/zh/mistakes/{$mistake->id}", ['correct' => true])->assertRedirect();

        $this->assertSame($before + 1, $mistake->refresh()->correct_streak);
    }

    public function test_chua_loi_sai_van_sai_thi_chuoi_ve_khong(): void
    {
        $mistake = Mistake::where('language', 'zh')->where('correct_streak', '>', 0)->firstOrFail();

        $this->patch("/zh/mistakes/{$mistake->id}", ['correct' => false])->assertRedirect();

        $this->assertSame(0, $mistake->refresh()->correct_streak);
    }

    public function test_du_ba_lan_dung_thi_ra_khoi_so(): void
    {
        $mistake = Mistake::where('language', 'zh')->firstOrFail();
        $mistake->update(['correct_streak' => 2]);

        $this->patch("/zh/mistakes/{$mistake->id}", ['correct' => true]);

        $this->get('/zh/mistakes')->assertInertia(fn ($page) => $page
            ->where('mistakes', fn ($rows) => collect($rows)->doesntContain('id', $mistake->id))
            ->etc());
    }
}
