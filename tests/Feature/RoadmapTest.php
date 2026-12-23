<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Content\Models\Word;
use Modules\Content\Services\StagePlanner;
use Modules\Core\Models\UserSetting;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use Modules\Exam\Services\ExamPaper;
use Modules\Review\Models\Card;
use Modules\Review\Models\WordCheck;
use Tests\TestCase;

/** Lộ trình theo năng lực: chặng, lên cấp, dò từ cấp dưới. Dùng từ vựng HSK 1–2 thật. */
class RoadmapTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private Level $hsk1;

    private Level $hsk2;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-23 09:00:00');
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--cap' => 'HSK2', '--thu-muc' => base_path('tests/fixtures/nguon')])->assertSuccessful();
        $this->artisan('hoc:sinh-bai-tap')->assertSuccessful();
        $this->actingAs($this->otherLearner());
        $this->hsk1 = Level::where('code', 'HSK1')->firstOrFail();
        $this->hsk2 = Level::where('code', 'HSK2')->firstOrFail();
    }

    private function roadmap(): array
    {
        return $this->get('/zh/roadmap')->assertOk()->viewData('page')['props']['roadmap'];
    }

    private function levelId(): ?int
    {
        return UserSetting::where('user_id', $this->otherLearner()->id)->first()?->level_ids['zh'] ?? null;
    }

    private function place(Level $level): void
    {
        $this->patch('/zh/placement/level', ['levelId' => $level->id])->assertRedirect();
    }

    /** Đánh dấu đã nhớ `$count` từ của cấp. */
    private function remember(Level $level, int $count): void
    {
        Word::where('level_id', $level->id)->learningOrder()->limit($count)->pluck('id')
            ->each(fn (int $id) => Card::create([
                'user_id' => $this->otherLearner()->id, 'language' => 'zh', 'word_id' => $id,
                'direction' => 'recognize', 'state' => 'review', 'due_at' => now()->addDays(5),
            ]));
    }

    /** Làm bài cuối cấp, đúng `$correct` trên 20 câu. */
    private function sitFinal(Level $level, int $correct): void
    {
        $exam = ExamTemplate::where('level_code', $level->code)->where('is_final', true)->firstOrFail();
        $questions = ExamPaper::questions($exam);
        // Một bài đọc có thể hỏi hai câu, nhưng không câu nào lặp lại.
        $this->assertCount(20, $questions->unique(fn (array $q) => $q['exercise']->id.$q['exercise']->payload['prompt']));
        $this->assertSame(['vocabulary' => 8, 'listening' => 4, 'reading' => 4, 'grammar' => 4], $questions->countBy('sectionKey')->all());

        $answers = $questions->map(fn (array $q, int $i) => $i < $correct ? $q['exercise']->payload['answerIndex'] : null);
        $this->post("/zh/exam/{$exam->id}", ['answers' => $answers->all()])->assertRedirect();
    }

    public function test_moi_cap_chia_thanh_chang_khoang_nam_muoi_tu(): void
    {
        $this->assertSame(0, Word::language('zh')->whereNull('stage')->count());
        foreach ([$this->hsk1, $this->hsk2] as $level) {
            $sizes = Word::where('level_id', $level->id)->get()->countBy('stage');
            $this->assertSame(range(1, $sizes->count()), $sizes->keys()->sort()->values()->all());
            // Seeder xếp vài từ mẫu trước, từ nhập sau điền tiếp cho đầy chặng 1.
            $sizes->each(fn (int $n) => $this->assertTrue($n >= 25 && $n < 75, "Chặng có $n từ"));
        }
    }

    public function test_duyet_nghia_hay_nhap_lai_khong_lam_tu_nhay_chang(): void
    {
        $before = Word::language('zh')->orderBy('id')->pluck('stage', 'id')->all();
        Word::where('level_id', $this->hsk1->id)->where('stage', 4)->update(['reviewed_at' => now()]);
        StagePlanner::assign('zh');

        $this->assertSame($before, Word::language('zh')->orderBy('id')->pluck('stage', 'id')->all());
        $this->assertSame(1, Word::language('zh')->learningOrder()->first()->stage);
    }

    public function test_ngay_xong_tinh_theo_so_tu_moi_moi_ngay(): void
    {
        $data = $this->roadmap();
        $total = $data['total'];

        $this->assertFalse($data['placed']);
        $this->assertSame((int) ceil($total * 0.8), $data['needed']);
        // 10 từ hôm nay, mỗi ngày sau thêm 10.
        $this->assertSame(
            now()->addDays((int) ceil($total / 10) - 1)->toDateString(),
            end($data['stages'])['finishOn'],
        );
    }

    public function test_du_ca_hai_dieu_kien_moi_len_cap(): void
    {
        $this->place($this->hsk1);
        $needed = $this->roadmap()['needed'];

        $this->remember($this->hsk1, $needed - 1);
        $this->sitFinal($this->hsk1, 20);
        $this->assertSame($this->hsk1->id, $this->levelId(), 'Thiếu một từ thì chưa lên.');

        // Từ cuối cùng vào nhịp ôn ngay trong phiên học.
        $card = Card::create([
            'user_id' => $this->otherLearner()->id, 'language' => 'zh', 'direction' => 'recognize', 'state' => 'learning',
            'due_at' => now(), 'word_id' => Word::where('level_id', $this->hsk1->id)->learningOrder()->skip($needed)->value('id'),
        ]);
        $this->post("/zh/review/{$card->id}", [
            'rating' => 'good', 'state' => 'review', 'stability' => 5, 'difficulty' => 5,
            'reps' => 2, 'lapses' => 0, 'dueAt' => now()->addDays(5)->toIso8601String(), 'durationMs' => 900,
        ])->assertRedirect();

        $this->assertSame($this->hsk2->id, $this->levelId());
        $this->get('/zh/today')->assertInertia(fn ($page) => $page->where('path.levelUp', $this->hsk2->label)->etc());
        $this->travel(8)->days();
        $this->get('/zh/today')->assertInertia(fn ($page) => $page->where('path.levelUp', null)->etc());
    }

    public function test_bai_cuoi_cap_duoi_nguong_thi_o_lai_dat_thi_len_va_bao_ngay(): void
    {
        $this->place($this->hsk1);
        $this->remember($this->hsk1, $this->roadmap()['needed']);

        $this->sitFinal($this->hsk1, 13);
        $this->assertSame($this->hsk1->id, $this->levelId());
        $this->assertSame(65, $this->roadmap()['examBest']);

        $this->sitFinal($this->hsk1, 14);
        $this->assertSame($this->hsk2->id, $this->levelId());
        $attempt = ExamAttempt::where('user_id', $this->otherLearner()->id)->latest('id')->first();
        $this->assertTrue($attempt->passed);
        $this->get("/zh/exam/report/{$attempt->id}")
            ->assertInertia(fn ($page) => $page->where('levelUp', $this->hsk2->label)->etc());
    }

    public function test_len_cap_roi_tu_cap_cu_chua_hoc_van_duoc_day_truoc(): void
    {
        $this->place($this->hsk1);
        $this->remember($this->hsk1, $this->roadmap()['needed']);
        $left = $this->hsk1->words()->count() - $this->roadmap()['needed'];
        $this->sitFinal($this->hsk1, 20);

        $this->assertSame($left, $this->roadmap()['lowerFirst']);
        $words = $this->get('/zh/learn')->viewData('page')['props']['words'];
        $this->assertSame([$this->hsk1->id], array_values(array_unique(array_column($words, 'levelId'))));
    }

    public function test_cap_sau_chua_co_tu_thi_o_lai(): void
    {
        $this->place($this->hsk2);
        $this->remember($this->hsk2, $this->hsk2->words()->count());
        $this->sitFinal($this->hsk2, 20);

        $this->assertSame($this->hsk2->id, $this->levelId());
        $this->assertFalse($this->roadmap()['nextReady']);
    }

    public function test_ha_nguong_trong_cai_dat_thi_duoc_len_cap(): void
    {
        $this->place($this->hsk1);
        $this->remember($this->hsk1, (int) ceil($this->hsk1->words()->count() * 0.6));
        $this->sitFinal($this->hsk1, 12);

        $this->patch('/zh/settings', [
            'newPerDay' => ['zh' => 10, 'en' => 10], 'reviewCap' => ['zh' => 120, 'en' => 120],
            'masteryThreshold' => 60, 'examThreshold' => 60, 'ttsEnabled' => true,
            'showPinyinFirst' => false, 'theme' => 'system',
        ])->assertSessionHasNoErrors();

        $this->assertSame($this->hsk2->id, $this->levelId());
    }

    public function test_do_tu_cap_duoi_sai_thi_hoc_dung_thi_thoi(): void
    {
        $this->place($this->hsk2);
        $total = $this->hsk1->words()->count();
        $page = $this->get('/zh/gap-check')->viewData('page')['props'];
        $this->assertSame($total, $page['remaining']);
        $this->assertCount(20, $page['questions']);

        // Câu đầu đúng, câu hai sai, câu ba không biết.
        [$right, $wrong, $unknown] = Exercise::whereIn('id', array_column(array_slice($page['questions'], 0, 3), 'id'))->get()->all();
        $this->post('/zh/gap-check', ['answers' => [
            $right->id => $right->payload['answerIndex'],
            $wrong->id => ($wrong->payload['answerIndex'] + 1) % 4,
            $unknown->id => null,
        ]])->assertSessionHas('gapResult.total', 3);

        $this->assertSame($total - 3, $this->get('/zh/gap-check')->viewData('page')['props']['remaining']);
        $learn = array_column($this->get('/zh/learn')->viewData('page')['props']['words'], 'id');
        $this->assertCount(10, $learn);
        $this->assertEqualsCanonicalizing([$wrong->word_id, $unknown->word_id], array_slice($learn, 0, 2));
        $this->assertNotContains($right->word_id, $learn);
    }

    public function test_khong_do_duoc_tu_ngoai_cap_duoi_hay_doi_ket_qua_da_co(): void
    {
        $this->place($this->hsk2);
        $of = fn (Level $level) => Exercise::where('key', 'like', 'mc:%')->where('level_id', $level->id)->firstOrFail();
        [$lower, $current] = [$of($this->hsk1), $of($this->hsk2)];

        $this->post('/zh/gap-check', ['answers' => [$current->id => $current->payload['answerIndex'], $lower->id => null]]);
        $this->post('/zh/gap-check', ['answers' => [$lower->id => $lower->payload['answerIndex']]]);

        $this->assertSame([$lower->word_id => false], WordCheck::pluck('known', 'word_id')->all());
    }

    public function test_cap_thap_nhat_khong_co_gi_de_do(): void
    {
        $this->get('/zh/gap-check')->assertInertia(fn ($page) => $page
            ->component('Review/GapCheck', false)->where('remaining', 0)->has('questions', 0)->etc());
    }
}
