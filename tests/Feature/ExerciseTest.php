<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;
use Modules\Content\Services\Import\GrammarImporter;
use Modules\Core\Services\Placement;
use Modules\Exam\Models\ExamTemplate;
use Modules\Exam\Services\ExamPaper;
use Modules\Practice\Models\Mistake;
use Modules\Review\Models\Card;
use Tests\TestCase;

/** Bài tập sinh từ từ vựng HSK 1–2 thật, và cách chọn bài cho từng người. */
class ExerciseTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--cap' => 'HSK2', '--thu-muc' => base_path('tests/fixtures/nguon')])->assertSuccessful();
        $this->artisan('hoc:sinh-bai-tap')->assertSuccessful();
        $this->actingAs($this->otherLearner());
    }

    private function generated(string $type, string $key = '%'): Collection
    {
        return Exercise::language('zh')->where('type', $type)->where('key', 'like', $key)->get();
    }

    public function test_moi_tu_mot_cau_trac_nghiem_co_dung_mot_dap_an(): void
    {
        $questions = $this->generated('multiple_choice', 'mc:%');
        $this->assertSame(Word::language('zh')->count(), $questions->count());

        $meanings = Word::language('zh')->pluck('meaning_vi', 'id');
        foreach ($questions as $q) {
            $this->assertCount(4, array_unique($q->payload['options']));
            $this->assertSame($meanings[$q->word_id], $q->payload['options'][$q->payload['answerIndex']]);
        }
        // Đáp án rải đều, không dồn vào một chữ cái.
        $this->assertCount(4, $questions->countBy(fn ($q) => $q->payload['answerIndex']));
    }

    public function test_tu_dong_nghia_khong_nam_chung_mot_de(): void
    {
        // 哪里 và 哪儿 đều là "ở đâu".
        foreach ($this->generated('multiple_choice') as $q) {
            $this->assertLessThanOrEqual(1, count(preg_grep('/ở đâu/u', $q->payload['options'])));
        }
        foreach ($this->generated('matching') as $q) {
            $this->assertLessThanOrEqual(1, count(preg_grep('/ở đâu/u', array_column($q->payload['right'], 'text'))));
        }
    }

    public function test_dien_tu_khong_lo_dap_an_o_cau_hay_pinyin(): void
    {
        $questions = $this->generated('fill_blank', 'fill:%');
        $this->assertGreaterThan(300, $questions->count());

        foreach ($questions as $q) {
            $answer = $q->payload['options'][$q->payload['answerIndex']];
            $this->assertSame(1, substr_count($q->payload['sentence'], '___'));
            $this->assertStringNotContainsString($answer, $q->payload['sentence']);
            // Pinyin không khoét được thì phải bỏ hẳn.
            $this->assertStringContainsString('___', $q->payload['reading'] ?? '___');
        }
    }

    public function test_hoi_nguoc_va_hoi_pinyin_chi_co_mot_dap_an_dung(): void
    {
        $words = Word::language('zh')->get()->keyBy('id');

        foreach ($this->generated('multiple_choice', 'rev:%') as $q) {
            $this->assertCount(4, array_unique($q->payload['options']));
            $this->assertSame($words[$q->word_id]->term, $q->payload['options'][$q->payload['answerIndex']]);
        }
        $readings = $this->generated('multiple_choice', 'py:%');
        $this->assertGreaterThan(450, $readings->count());
        foreach ($readings as $q) {
            $this->assertCount(4, array_unique($q->payload['options']));
            $this->assertSame($words[$q->word_id]->reading, $q->payload['options'][$q->payload['answerIndex']]);
        }
    }

    public function test_bai_luong_tu_khong_dua_luong_tu_dung_vao_phuong_an_sai(): void
    {
        $questions = $this->generated('fill_blank', 'mw:%');
        $this->assertGreaterThan(50, $questions->count());

        foreach ($questions as $q) {
            $valid = Word::find($q->word_id)->extra['classifiers'];
            $this->assertCount(4, array_unique($q->payload['options']));
            $this->assertSame([$q->payload['options'][$q->payload['answerIndex']]], array_values(array_intersect($q->payload['options'], $valid)));
            $this->assertNotContains('个', $q->payload['options']);
        }
    }

    public function test_bai_doc_du_sau_cap_ca_hai_ngon_ngu(): void
    {
        foreach (['zh', 'en'] as $language) {
            $items = Exercise::language($language)->where('type', 'reading')->where('key', 'like', 'read:%')->get();
            $this->assertCount(6, $items->pluck('level_id')->unique());
            foreach ($items as $item) {
                foreach ($item->payload['questions'] as $question) {
                    $this->assertCount(4, array_unique($question['options']));
                    $this->assertArrayHasKey($question['answerIndex'], $question['options']);
                }
            }
        }
    }

    public function test_bai_nghe_hieu_chi_co_mot_ban_dich_khop(): void
    {
        $questions = $this->generated('listening');
        $this->assertGreaterThan(300, $questions->count());

        $translations = Sentence::language('zh')->pluck('translation_vi', 'id');
        foreach ($questions as $q) {
            $this->assertCount(4, array_unique($q->payload['options']));
            $this->assertSame($translations[(int) substr($q->key, 5)], $q->payload['options'][$q->payload['answerIndex']]);
        }
    }

    public function test_ngu_phap_du_muoi_hai_cap_va_dap_an_khong_don_mot_cho(): void
    {
        foreach (['zh', 'en'] as $language) {
            $points = collect(GrammarImporter::read($language));
            $right = $points->flatMap(fn (array $p) => array_column($p['questions'], 'options'))->map(fn (array $o) => $o[0]);
            $items = Exercise::language($language)->where('type', 'grammar')->get();

            $this->assertCount(6, $items->countBy('level_id')->filter(fn (int $n) => $n === 8));
            $this->assertCount(4, $items->countBy(fn (Exercise $e) => $e->payload['answerIndex']));
            foreach ($items as $item) {
                $this->assertCount(4, array_unique($item->payload['options']));
                $this->assertContains($item->payload['options'][$item->payload['answerIndex']], $right);
                $this->assertSame(mb_strpos($item->payload['sentence'], '___'), $item->payload['blankIndex']);
            }
        }
    }

    public function test_dau_vao_do_ca_nghe_doc_ngu_phap(): void
    {
        $questions = Placement::questions('zh');

        $this->assertSame(['multiple_choice'], $questions->pluck('type')->unique()->values()->all());
        // Mỗi cấp mười câu: hai nghe, hai đọc, hai ngữ pháp, còn lại là từ vựng.
        $this->assertCount(4, $questions->filter(fn ($q) => ($q->payload['ask'] ?? null) === 'listen'));
        $this->assertCount(4, $questions->filter(fn ($q) => ($q->payload['ask'] ?? null) === 'blank'));
        $this->assertCount(4, $questions->filter(fn ($q) => isset($q->payload['passage'])));
    }

    public function test_go_sai_va_viet_sai_vao_so_loi_moi_tu_mot_dong(): void
    {
        $word = Word::where('term', '苹果')->firstOrFail();
        $wrong = fn (string $kind, ?string $answer = null) => $this->post("/zh/practice/words/{$word->id}/wrong", ['kind' => $kind, 'yourAnswer' => $answer]);

        $wrong('typing', 'ping2guo')->assertRedirect();
        $wrong('typing', 'pinguo')->assertRedirect();
        $wrong('writing')->assertRedirect();
        $wrong('khac')->assertSessionHasErrors('kind');
        $this->post("/en/practice/words/{$word->id}/wrong", ['kind' => 'typing'])->assertNotFound();

        $mistakes = Mistake::where('user_id', $this->otherLearner()->id)->orderBy('id')->get();
        $this->assertSame([['pinguo', $word->reading], ['—', '苹果']], $mistakes->map(fn ($m) => [$m->your_answer, $m->correct_answer])->all());
        // Đề viết chữ không được để lộ chữ.
        $this->assertStringNotContainsString('苹果', $mistakes[1]->prompt);
    }

    public function test_nut_on_phan_yeu_mo_dung_dang_bai(): void
    {
        $this->get('/zh/practice?dang=listening')->assertInertia(fn ($page) => $page->where('initialFilter', 'listening')->etc());
        $this->get('/zh/practice?dang=bay-ba')->assertInertia(fn ($page) => $page->where('initialFilter', 'all')->etc());
    }

    public function test_sap_xep_cau_luon_bi_xao(): void
    {
        foreach ($this->generated('sentence_order') as $q) {
            $this->assertNotSame($q->payload['answer'], $q->payload['tokens']);
            $this->assertEqualsCanonicalizing($q->payload['answer'], $q->payload['tokens']);
        }
    }

    public function test_sinh_lai_khong_nhan_doi_va_so_loi_sai_van_noi_dung_bai(): void
    {
        $exercise = $this->generated('multiple_choice', 'mc:%')->first();
        $this->post("/zh/practice/{$exercise->id}/wrong", []);
        $total = Exercise::count();

        $this->artisan('hoc:sinh-bai-tap')->assertSuccessful();

        $this->assertSame($total, Exercise::count());
        $this->assertTrue(Mistake::where('exercise_id', $exercise->id)->exists());
        $this->assertSame($exercise->payload, $exercise->fresh()->payload);
    }

    public function test_sua_nghia_thi_bai_tap_doi_theo(): void
    {
        $word = Word::where('term', '苹果')->firstOrFail();

        $this->patch("/zh/curate/{$word->id}", ['meaningVi' => 'trái táo', 'reviewed' => true])->assertRedirect();

        $question = Exercise::where('key', "mc:{$word->id}")->firstOrFail()->payload;
        $this->assertSame('trái táo', $question['options'][$question['answerIndex']]);
        $this->assertSame('trái táo', Exercise::where('key', "rev:{$word->id}")->firstOrFail()->payload['prompt']);
        $matching = $this->generated('matching')
            ->first(fn ($q) => in_array("w{$word->id}", array_column($q->payload['left'], 'id'), true));
        $this->assertContains('trái táo', array_column($matching->payload['right'], 'text'));
    }

    public function test_bai_tap_uu_tien_tu_dang_hoc_va_khong_gui_ca_kho(): void
    {
        $this->get('/zh/learn');
        $learning = Card::where('user_id', $this->otherLearner()->id)->pluck('word_id');
        $this->assertCount(10, $learning);

        $exercises = collect($this->get('/zh/practice')->viewData('page')['props']['exercises']);
        $this->assertLessThan(90, $exercises->count());

        $choices = $exercises->where('payload.type', 'multiple_choice')->pluck('id');
        $this->assertEqualsCanonicalizing($learning, Exercise::whereIn('id', $choices)->pluck('word_id'));
    }

    public function test_bo_bai_trong_ngay_khong_doi_sang_ngay_thi_doi(): void
    {
        $this->travelTo('2026-12-23 09:00:00');
        $ids = fn () => array_column($this->get('/zh/practice')->viewData('page')['props']['exercises'], 'id');
        $today = $ids();

        $this->assertSame($today, $ids());
        $this->travel(1)->days();
        $this->assertNotSame($today, $ids());
    }

    public function test_kiem_tra_dau_vao_hai_muoi_cau_khac_nhau_chia_deu_cap(): void
    {
        $first = Placement::questions('zh');
        $this->assertCount(20, $first->unique('id'));
        $this->assertSame([10, 10], $first->countBy('level_id')->values()->all());

        // Làm đúng hết HSK 1, bỏ trống HSK 2 thì xếp vào HSK 1.
        $hsk1 = Level::where('code', 'HSK1')->value('id');
        $answers = $first->mapWithKeys(fn ($q) => [
            $q->id => $q->level_id === $hsk1 ? $q->payload['answerIndex'] : null,
        ])->all();
        $this->post('/zh/placement', ['answers' => $answers])->assertSessionHas('status', 'Đúng 10/20 câu.');
        $this->get('/zh/placement')->assertInertia(fn ($page) => $page->where('chosenLevelId', $hsk1)->etc());

        // Lượt sau ra đề khác.
        $this->assertNotSame($first->pluck('id')->all(), Placement::questions('zh')->pluck('id')->all());
    }

    public function test_bai_danh_gia_chi_lay_cau_dung_cap(): void
    {
        $template = ExamTemplate::where('level_code', 'HSK2')->firstOrFail();
        $exercises = ExamPaper::questions($template)->pluck('exercise');

        $this->assertCount(10, $exercises->unique(fn (Exercise $e) => $e->id.$e->payload['prompt']));
        $this->assertSame([Level::where('code', 'HSK2')->value('id')], $exercises->pluck('level_id')->unique()->all());
    }

    public function test_trang_tu_vung_tim_o_server_va_khong_gui_ca_kho(): void
    {
        $this->get('/zh/vocabulary')->assertInertia(fn ($page) => $page
            ->has('words', 100)->where('total', Word::language('zh')->count())->etc());
        $this->get('/zh/vocabulary?limit=200')->assertInertia(fn ($page) => $page->has('words', 200)->etc());

        // Tìm được từ nằm ngoài trăm từ đầu, từ khớp hẳn đứng trước.
        $this->get('/zh/vocabulary?q='.urlencode('苹果'))->assertInertia(fn ($page) => $page
            ->where('words.0.term', '苹果')->etc());
        $this->get('/zh/vocabulary?q=%25')->assertInertia(fn ($page) => $page->where('total', 0)->etc());

        $hsk2 = Level::where('code', 'HSK2')->value('id');
        $this->get("/zh/vocabulary?level={$hsk2}")->assertInertia(fn ($page) => $page
            ->where('total', Word::where('level_id', $hsk2)->count())->where('words.0.levelId', $hsk2)->etc());
    }

    public function test_bao_sai_nghia_dua_tu_len_dau_hang_cho_duyet(): void
    {
        $word = Word::language('zh')->whereNotNull('reviewed_at')->firstOrFail();

        $this->post("/zh/words/{$word->id}/report")->assertRedirect();
        $this->get('/zh/curate')->assertInertia(fn ($page) => $page
            ->where('words.0.id', $word->id)->where('words.0.reported', true)->etc());

        $this->patch("/zh/curate/{$word->id}", ['meaningVi' => $word->meaning_vi, 'reviewed' => true]);
        $this->assertNull($word->fresh()->reported_at);

        $this->post("/en/words/{$word->id}/report")->assertNotFound();
    }

    public function test_han_on_gui_gio_utc_duoc_luu_dung_gio_viet_nam(): void
    {
        $this->travelTo('2026-12-23 09:00:00');
        $this->get('/zh/learn');
        $card = Card::where('user_id', $this->otherLearner()->id)->firstOrFail();

        $this->post("/zh/review/{$card->id}", [
            'rating' => 'good', 'state' => 'learning', 'stability' => 2, 'difficulty' => 5, 'reps' => 1, 'lapses' => 0,
            // 10 phút sau, theo giờ UTC như trình duyệt vẫn gửi.
            'dueAt' => '2026-12-23T02:10:00.000Z', 'durationMs' => 900,
        ]);

        $this->assertSame('2026-12-23 09:10:00', $card->fresh()->due_at->toDateTimeString());
    }
}
