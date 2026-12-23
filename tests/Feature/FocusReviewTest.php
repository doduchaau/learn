<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
use Modules\Review\Models\Card;
use Tests\TestCase;

/** Ôn chọn lọc: từ khó và theo chủ đề, trên từ HSK 1–2 thật. */
class FocusReviewTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--cap' => 'HSK2', '--thu-muc' => base_path('tests/fixtures/nguon')])->assertSuccessful();
        $this->actingAs($this->otherLearner());
    }

    private function card(string $term, array $values = []): Card
    {
        return Card::create([
            'user_id' => $this->otherLearner()->id, 'language' => 'zh', 'word_id' => Word::where('term', $term)->value('id'),
            'direction' => 'recognize', 'state' => 'review', 'due_at' => now()->addDays(5), 'lapses' => 0, ...$values,
        ]);
    }

    public function test_tu_kho_chi_gom_the_quen_nhieu_lan_cua_minh(): void
    {
        $later = $this->card('苹果', ['lapses' => 2]);
        $sooner = $this->card('学校', ['lapses' => 5, 'due_at' => now()->addDay()]);
        $this->card('米饭', ['lapses' => 1]);
        $this->card('茶', ['lapses' => 4, 'user_id' => $this->learner()->id]);

        $this->get('/zh/review/focus')->assertInertia(fn ($page) => $page
            ->component('Review/Review')->where('focus', 'Từ khó')
            ->where('dueCards', fn ($cards) => $cards->pluck('id')->all() === [$sooner->id, $later->id])
            ->has('words', 2)->where('newCards', [])->where('exercises', [])->where('mistakes', [])->etc());

        $this->get('/zh/today')->assertInertia(fn ($page) => $page->where('focus.hard', 2)->etc());
    }

    public function test_on_theo_chu_de_lay_the_da_hoc_va_bai_tap_cung_chu_de(): void
    {
        $this->artisan('hoc:sinh-bai-tap')->assertSuccessful();
        $apple = $this->card('苹果');
        $this->card('学校');
        $this->card('米饭', ['state' => 'new']);

        $page = $this->get('/zh/review/focus?topic='.urlencode('Ăn uống'))->assertOk()->viewData('page')['props'];

        $this->assertSame([$apple->id], array_column($page['dueCards'], 'id'));
        $this->assertNotEmpty($page['exercises']);
        $wordIds = Exercise::whereIn('id', array_column($page['exercises'], 'id'))->pluck('word_id');
        $this->assertSame(['Ăn uống'], Word::whereIn('id', $wordIds)->distinct()->pluck('topic')->all());

        $this->get('/zh/review/focus?topic=bay-ba')->assertSessionHasErrors('topic');
    }

    public function test_moi_chu_de_deu_co_tu_o_hsk_1_2(): void
    {
        foreach (['Công việc', 'IT', 'Du lịch', 'Ăn uống'] as $topic) {
            $this->assertGreaterThanOrEqual(3, Word::language('zh')->where('topic', $topic)->count(), $topic);
        }
    }
}
