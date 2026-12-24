<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Models\QuizAttempt;
use Modules\Exam\Models\ToeicLesson;
use Modules\Exam\Services\LessonFile;
use Tests\TestCase;

/** Bài ngắn bốc ngẫu nhiên từ các đề TOEIC, và file lời giải. Đề ở đây là nội dung giả. */
class ToeicQuizTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private string $file;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
        $this->file = sys_get_temp_dir().'/loi-giai-'.uniqid().'.txt';
    }

    protected function tearDown(): void
    {
        File::delete($this->file);
        parent::tearDown();
    }

    /** Đề có 3 nhóm nghe ba câu (câu 1–9) và 20 câu đơn Part 5 (câu 10–29); đáp án đều là B. */
    private function exam(string $slug): MockExam
    {
        $no = 0;
        $item = function () use (&$no): array {
            return ['no' => ++$no, 'prompt' => "Question $no", 'answer' => 1, 'options' => array_map(fn ($text) => ['text' => $text], ['one', 'two', 'three', 'four'])];
        };
        $part = fn (string $key, string $skill, array $groups) => [
            'key' => $key, 'skill' => $skill, 'label' => $key, 'kind' => 'choice', 'points' => null, 'minChars' => null, 'groups' => $groups,
        ];

        return MockExam::create([
            'slug' => $slug, 'language' => 'en', 'level_code' => 'TOEIC-LR', 'title' => $slug, 'is_sample' => false,
            'duration_min' => 120, 'question_count' => 29,
            'content' => ['exam' => 'toeic', 'parts' => [
                $part('L3', 'listening', array_map(fn () => ['audio' => 'a.mp3', 'script' => [['who' => 'W', 'text' => 'Secret words']], 'items' => [$item(), $item(), $item()]], range(1, 3))),
                $part('R5', 'reading', array_map(fn () => ['items' => [$item()]], range(1, 20))),
            ]],
        ]);
    }

    private function explain(MockExam $exam, array $numbers): void
    {
        foreach ($numbers as $no) {
            ToeicLesson::create(['mock_exam_id' => $exam->id, 'no' => $no, 'body' => [
                'topic' => 'Giới từ', 'translation' => "Dịch câu $no", 'why' => 'Vì thế', 'wrong' => [], 'vocab' => [],
            ]]);
        }
    }

    private function start(array $parts, int $size): QuizAttempt
    {
        $this->post('/en/exam/quiz', ['parts' => $parts, 'size' => $size])->assertRedirect();

        return QuizAttempt::latest('id')->firstOrFail();
    }

    public function test_boc_cau_giu_nguyen_nhom_va_danh_so_lai(): void
    {
        foreach (['de-a', 'de-b'] as $slug) {
            $this->explain($this->exam($slug), range(1, 29));
        }

        $attempt = $this->start(['L3', 'R5'], 20);

        $this->assertSame(20, $attempt->total);
        $this->assertCount(20, array_unique($attempt->question_keys));
        [$listening, $reading] = $attempt->content['parts'];
        $this->assertSame(['L3', 'R5'], [$listening['key'], $reading['key']]);
        foreach ($listening['groups'] as $group) {
            $this->assertCount(3, $group['items']);
            $first = $group['items'][0]['originNo'];
            $this->assertSame([$first, $first + 1, $first + 2], array_column($group['items'], 'originNo'));
        }
        $numbers = collect($attempt->content['parts'])->pluck('groups')->flatten(1)->pluck('items')->flatten(1)->pluck('no');
        $this->assertSame(range(1, 20), $numbers->all());
    }

    public function test_chi_lay_cau_da_co_loi_giai(): void
    {
        $exam = $this->exam('de-a');
        // Nhóm 1–3 mới giải hai câu thì chưa được dùng.
        $this->explain($exam, [1, 2, 10, 11]);

        $this->get('/en/exam')->assertInertia(fn ($page) => $page
            ->has('quiz.parts', 1)->where('quiz.parts.0.key', 'R5')->where('quiz.parts.0.count', 2)->etc());
        $this->assertEqualsCanonicalizing(["{$exam->id}:10", "{$exam->id}:11"], $this->start(['R5'], 10)->question_keys);
        $this->post('/en/exam/quiz', ['parts' => ['L3'], 'size' => 10])->assertSessionHasErrors('parts.0');
    }

    public function test_luot_sau_uu_tien_cau_chua_gap(): void
    {
        $this->explain($this->exam('de-a'), range(10, 29));

        $first = $this->start(['R5'], 10)->question_keys;
        $second = $this->start(['R5'], 10)->question_keys;

        $this->assertSame([], array_intersect($first, $second));
    }

    public function test_dang_lam_khong_lo_dap_an_nop_xong_co_loi_giai(): void
    {
        $this->explain($this->exam('de-a'), range(1, 29));
        $attempt = $this->start(['L3', 'R5'], 10);
        $url = "/en/exam/quiz/{$attempt->id}";

        $props = json_encode($this->get($url)->assertOk()->viewData('page')['props']);
        $this->assertDoesNotMatchRegularExpression('/"(answer|script|translation)":/', $props);

        $this->patch($url, ['answers' => [1 => 1]])->assertRedirect($url);
        $this->assertSame([1 => 1], $attempt->refresh()->answers);
        $this->get("$url/report")->assertRedirect($url);

        $this->post($url, ['answers' => [1 => 1, 2 => 1, 3 => 0]])->assertRedirect("$url/report");
        $this->assertSame(2, $attempt->refresh()->correct);

        $origin = explode(':', $attempt->question_keys[0])[1];
        $this->get("$url/report")->assertInertia(fn ($page) => $page
            ->component('Exam/QuizReport')
            ->where('correct.1', true)->where('correct.3', false)
            ->where('lessons.1.translation', "Dịch câu $origin")->etc());

        // Nộp rồi thì không sửa bài được nữa.
        $this->post($url, ['answers' => [1 => 0]])->assertRedirect("$url/report");
        $this->assertSame(2, $attempt->refresh()->correct);
    }

    public function test_khong_xem_duoc_bai_cua_nguoi_khac_va_khong_co_o_tieng_trung(): void
    {
        $this->explain($this->exam('de-a'), range(10, 29));
        $attempt = $this->start(['R5'], 10);

        $this->get("/zh/exam/quiz/{$attempt->id}")->assertNotFound();
        $this->post('/zh/exam/quiz', ['parts' => ['R5'], 'size' => 10])->assertNotFound();
        $this->get('/zh/exam')->assertInertia(fn ($page) => $page->where('quiz', null)->etc());
        $this->actingAs($this->otherLearner())->get("/en/exam/quiz/{$attempt->id}")->assertNotFound();
    }

    public function test_nhap_file_loi_giai(): void
    {
        $exam = $this->exam('de-a');
        File::put($this->file, <<<'TXT'
            đề: de-a
            # 10 B | Từ loại · danh từ
            dịch: Câu này nghĩa là: hai.
            cấu trúc: a + N
            vì: Sau mạo từ cần danh từ.
            A: Động từ.
            C: Tính từ.
            D: Trạng từ.
            từ: two (n) = số hai; one = một
            # 11 B | Từ vựng
            dịch: Hai.
            vì: Hợp nghĩa.
            sai: Ba từ kia lạc ý, sức khoẻ, y tế
            TXT);

        $this->artisan('hoc:nhap-giai-thich', ['file' => [$this->file]])->assertSuccessful();
        $this->artisan('hoc:nhap-giai-thich', ['file' => [$this->file]])->assertSuccessful();

        $this->assertSame([10, 11], $exam->lessons()->orderBy('no')->pluck('no')->all());
        $body = $exam->lessons()->where('no', 10)->first()->body;
        $this->assertSame('Câu này nghĩa là: hai.', $body['translation']);
        $this->assertSame(['Động từ.', 'Tính từ.', 'Trạng từ.'], [$body['wrong'][0], $body['wrong'][2], $body['wrong'][3]]);
        $this->assertSame(['word' => 'two (n)', 'meaning' => 'số hai'], $body['vocab'][0]);
    }

    public function test_loi_giai_lech_dap_an_hoac_thieu_y_thi_khong_nhap(): void
    {
        $exam = $this->exam('de-a');
        $text = "đề: de-a\n# 10 A | Từ loại\ndịch: x\nvì: y\nsai: z\n# 11 B | Từ vựng\ndịch: x\nvì: y\nA: z\n# 99 B | Từ vựng\nlạ: x";
        $parsed = LessonFile::parse($text);
        $this->assertCount(1, $parsed['errors']);
        $this->assertCount(3, LessonFile::check($parsed['lessons']['de-a'], $exam->content));

        File::put($this->file, $text);
        $this->artisan('hoc:nhap-giai-thich', ['file' => [$this->file]])->assertFailed();
        $this->assertSame(0, $exam->lessons()->count());
    }
}
