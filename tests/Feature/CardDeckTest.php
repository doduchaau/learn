<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Core\Services\Placement;
use Modules\Review\Models\Card;
use Tests\TestCase;

/** Thẻ của từ mới sinh dần cho từng người, bắt đầu từ tài khoản chưa có thẻ nào. */
class CardDeckTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-23 09:00:00');
        $this->actingAs($this->otherLearner());
    }

    private function setNewPerDay(int $count): void
    {
        $this->patch('/zh/settings', [
            'newPerDay' => ['zh' => $count, 'en' => $count], 'reviewCap' => ['zh' => 120, 'en' => 120],
            'masteryThreshold' => 80, 'examThreshold' => 70, 'ttsEnabled' => true,
            'showPinyinFirst' => false, 'theme' => 'system',
        ])->assertSessionHasNoErrors();
    }

    private function studySession(): array
    {
        return $this->get('/zh/review')->viewData('page')['props'];
    }

    private function rate(int $cardId, string $state = 'review'): void
    {
        $this->post("/zh/review/$cardId", [
            'rating' => 'good', 'state' => $state, 'stability' => 3, 'difficulty' => 5,
            'reps' => 1, 'lapses' => 0, 'dueAt' => now()->addDays(3)->toIso8601String(), 'durationMs' => 1000,
        ])->assertRedirect();
    }

    public function test_tai_khoan_moi_co_tu_de_hoc_ngay(): void
    {
        $this->setNewPerDay(3);
        $this->assertSame(0, Card::where('user_id', $this->otherLearner()->id)->count());

        $this->get('/zh/today')->assertInertia(fn ($page) => $page->where('progress.zh.newAvailable', 3)->etc());
        $new = $this->studySession()['newCards'];

        $this->assertCount(3, $new);
        $this->assertSame(['recognize'], array_values(array_unique(array_column($new, 'direction'))));
    }

    public function test_mo_lai_trang_van_ra_dung_nhung_tu_do(): void
    {
        $this->setNewPerDay(3);
        $first = $this->studySession()['newCards'];
        $learn = $this->get('/zh/learn')->viewData('page')['props']['words'];

        $this->assertSame($first, $this->studySession()['newCards']);
        $this->assertSame(array_column($first, 'wordId'), array_column($learn, 'id'));
        $this->assertSame(3, Card::where('user_id', $this->otherLearner()->id)->count());
    }

    public function test_hoc_du_gioi_han_thi_hom_nay_het_tu_moi_mai_moi_co_tiep(): void
    {
        $this->setNewPerDay(2);
        foreach ($this->studySession()['newCards'] as $card) {
            $this->rate($card['id'], 'learning');
        }
        $this->assertSame([], $this->studySession()['newCards']);

        $this->travel(1)->days();
        $this->assertCount(2, $this->studySession()['newCards']);
    }

    public function test_nho_duoc_mot_chieu_thi_hom_sau_mo_hai_chieu_con_lai_o_phan_on(): void
    {
        $this->setNewPerDay(1);
        $card = $this->studySession()['newCards'][0];
        $this->rate($card['id']);
        $this->assertSame([], $this->studySession()['dueCards']);

        $this->travel(1)->days();
        $session = $this->studySession();

        $this->assertEqualsCanonicalizing(['recall', 'listen'], array_column($session['dueCards'], 'direction'));
        $this->assertSame([$card['wordId']], array_values(array_unique(array_column($session['dueCards'], 'wordId'))));
        // Chiều mới mở không chiếm chỗ của từ mới.
        $this->assertCount(1, $session['newCards']);
        $this->assertNotSame($card['wordId'], $session['newCards'][0]['wordId']);
    }

    public function test_dang_hoc_do_thi_chua_mo_chieu_khac(): void
    {
        $this->setNewPerDay(1);
        $this->rate($this->studySession()['newCards'][0]['id'], 'learning');

        $this->assertSame(1, Card::where('user_id', $this->otherLearner()->id)->count());
    }

    public function test_tu_moi_bat_dau_tu_cap_hien_tai(): void
    {
        $hsk2 = Level::where('code', 'HSK2')->firstOrFail();
        Placement::setLevel($this->otherLearner(), 'zh', $hsk2->id);

        $ids = array_column($this->studySession()['newCards'], 'wordId');

        $this->assertNotEmpty($ids);
        $this->assertSame([$hsk2->id], Word::whereIn('id', $ids)->distinct()->pluck('level_id')->all());
    }

    public function test_tu_da_duyet_nghia_duoc_hoc_truoc(): void
    {
        $this->setNewPerDay(3);
        $ids = array_column($this->studySession()['newCards'], 'wordId');

        $this->assertSame(0, Word::whereIn('id', $ids)->unreviewed()->count());
    }

    public function test_duyet_ca_loat_chi_dung_tu_cua_ngon_ngu_dang_xem(): void
    {
        $zh = Word::language('zh')->unreviewed()->pluck('id');
        $en = Word::language('en')->unreviewed()->firstOrFail();

        $this->post('/zh/curate/approve', ['ids' => [...$zh, $en->id]])->assertRedirect();

        $this->assertSame(0, Word::language('zh')->unreviewed()->count());
        $this->assertNull($en->refresh()->reviewed_at);
    }
}
