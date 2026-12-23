<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Modules\Exam\Models\MockAttempt;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Services\Blueprints;
use Modules\Exam\Services\MockPaper;
use Modules\Exam\Services\PdfReader;
use Modules\Exam\Services\ToeicBlueprint;
use Modules\Exam\Services\ToeicRubric;
use Modules\Exam\Services\ToeicScorer;
use Modules\Exam\Services\ToeicSource;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Thi thử TOEIC bốn kỹ năng: cấu trúc, quy điểm, ghi âm, tự chấm, và đọc PDF của ETS. */
class ToeicTest extends TestCase
{
    use RefreshDatabase;

    private const SLUG = 'test-toeic';

    protected $seed = true;

    private string $recordings;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
        $this->recordings = sys_get_temp_dir().'/toeic-ghi-am-'.uniqid();
        config(['exam.recordings' => $this->recordings]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory(storage_path('app/private/de-thi/'.self::SLUG));
        File::deleteDirectory($this->recordings);
        parent::tearDown();
    }

    /** Đề đủ số câu, nội dung giả; đáp án của mọi câu đều là A. */
    private function exam(string $level): MockExam
    {
        $raw = MockPaper::skeleton($level);
        array_walk_recursive($raw['parts'], function (&$value) {
            $value = $value === '' ? 'word' : $value;
        });
        ['content' => $content, 'errors' => $errors, 'count' => $count] = MockPaper::read($raw);
        $this->assertSame([], $errors);

        return MockExam::updateOrCreate(['slug' => self::SLUG], [
            'language' => 'en', 'level_code' => $level, 'title' => 'Đề thử', 'is_sample' => false,
            'duration_min' => Blueprints::duration($level), 'question_count' => $count, 'content' => $content,
        ]);
    }

    private function begin(string $level): MockAttempt
    {
        $this->post("/en/mock/{$this->exam($level)->id}/start")->assertRedirect();

        return MockAttempt::latest('id')->firstOrFail();
    }

    /** File thật trên đĩa: file giả của Laravel đoán kiểu theo tên nên không kiểm được bộ lọc. */
    private function upload(string $bytes): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'toeic');
        File::put($path, $bytes);

        return new UploadedFile($path, 'a.webm', 'audio/webm', null, true);
    }

    private function audio(): UploadedFile
    {
        // Phần đầu của một file WebM, đủ để nhận ra kiểu file.
        return $this->upload(hex2bin('1a45dfa39f4286810142f7810142f2810442f381084282847765626d42878104428581021853806701ffffffffffffff'));
    }

    public function test_cau_truc_dung_so_tay_cua_ets(): void
    {
        $lr = ToeicBlueprint::payload(ToeicBlueprint::LISTENING_READING);
        $this->assertSame([200, 120], [$lr['questionCount'], $lr['durationMin']]);
        $this->assertSame([[6, 25, 39, 30], [30, 16, 54]], array_map(fn ($s) => array_column($s['parts'], 'count'), $lr['skills']));

        $sw = ToeicBlueprint::payload(ToeicBlueprint::SPEAKING_WRITING);
        $this->assertSame([[2, 2, 3, 3, 1], [5, 2, 1]], array_map(fn ($s) => array_column($s['parts'], 'count'), $sw['skills']));

        foreach (ToeicBlueprint::parts(ToeicBlueprint::SPEAKING_WRITING) as $part) {
            $this->assertEqualsCanonicalizing(range(0, $part['scale']), array_keys(ToeicRubric::GUIDES[$part['key']]));
            if ($part['kind'] === 'speech') {
                $this->assertCount($part['count'], $part['respond']);
            }
        }
    }

    public function test_diem_quy_doi_tang_dan_va_nam_trong_thang(): void
    {
        foreach (['listening', 'reading'] as $skill) {
            $scores = array_map(fn (int $right) => ToeicScorer::scaled($skill, $right, 100), range(0, 100));
            $sorted = $scores;
            sort($sorted);
            $this->assertSame($sorted, $scores);
            $this->assertSame([5, 495], [$scores[0], $scores[100]]);
            $this->assertSame([], array_filter($scores, fn (int $score) => $score % 5 !== 0));
        }
    }

    #[DataProvider('ratios')]
    public function test_nop_bai_nghe_doc_ra_diem_tren_990(int $listening, int $reading, array $scores): void
    {
        $attempt = $this->begin(ToeicBlueprint::LISTENING_READING);
        $answers = [];
        foreach (range(1, 200) as $no) {
            $right = $no <= 100 ? $no <= $listening : $no - 100 <= $reading;
            $answers[$no] = $right ? 0 : 1;
        }
        $this->post("/en/mock/attempts/{$attempt->id}", ['answers' => $answers])->assertRedirect("/en/mock/attempts/{$attempt->id}/report");

        $attempt->refresh();
        $this->assertEquals($scores, $attempt->scores);
        $this->assertSame(array_sum($scores), $attempt->total);
        $this->assertNull($attempt->passed);
        $this->get("/en/mock/attempts/{$attempt->id}/report")->assertOk()->assertInertia(fn ($page) => $page
            ->component('Exam/ToeicReport')
            ->where('summary.listening.earned', $listening)->where('summary.reading.possible', 100)->etc());
    }

    public static function ratios(): array
    {
        return [
            'sai hết' => [0, 0, ['listening' => 5, 'reading' => 5]],
            'làm được khá' => [80, 70, ['listening' => 420, 'reading' => 300]],
            'đúng hết' => [100, 100, ['listening' => 495, 'reading' => 495]],
        ];
    }

    public function test_dang_thi_khong_lo_dap_an_va_vao_dung_phong(): void
    {
        foreach (ToeicBlueprint::levels() as $level) {
            $attempt = $this->begin($level);
            $page = $this->get("/en/mock/attempts/{$attempt->id}")->assertOk()->viewData('page');
            $this->assertSame('Exam/ToeicRunner', $page['component']);
            $this->assertDoesNotMatchRegularExpression('/"(answer|sample|explain)":/', json_encode($page['props']['content']));
        }
    }

    public function test_noi_va_viet_ghi_am_roi_tu_cham_theo_thang_ets(): void
    {
        $attempt = $this->begin(ToeicBlueprint::SPEAKING_WRITING);
        $base = "/en/mock/attempts/{$attempt->id}";
        foreach (range(1, 11) as $no) {
            $this->post("$base/recordings/$no", ['audio' => $this->audio()])->assertNoContent();
        }
        $this->get($base)->assertInertia(fn ($page) => $page->where('recorded', range(1, 11))->etc());

        // Người thi không tự khai được là đã nói; chỉ file ghi âm mới tính.
        $this->post($base, ['answers' => array_fill_keys(range(12, 19), 'My answer.')])->assertRedirect();
        $attempt->refresh();
        $this->assertCount(19, $attempt->answers);
        $this->assertCount(19, $attempt->toPayload()['waiting']);
        $this->get("$base/recordings/1")->assertOk();

        $scores = [];
        foreach (MockPaper::items($attempt->content) as $no => ['part' => $part]) {
            $scores[$no] = array_fill(0, ToeicScorer::criteria($part), $part['scale']);
        }
        $this->patch("$base/self-score", ['scores' => $scores])->assertRedirect();
        $attempt->refresh();
        $this->assertEquals(['speaking' => 200, 'writing' => 200], $attempt->scores);
        $this->assertSame([], $attempt->toPayload()['waiting']);

        // 41 điểm thô phần Nói; bỏ 5 điểm câu cuối còn 36/41 => 180.
        $this->patch("$base/self-score", ['scores' => [11 => [0]]])->assertRedirect();
        $this->assertSame(180, $attempt->refresh()->scores['speaking']);

        $this->patch("$base/self-score", ['scores' => [1 => [4, 3]]])->assertStatus(422);
        $this->patch("$base/self-score", ['scores' => [1 => [3]]])->assertStatus(422);
        $this->post("$base/recordings/1", ['audio' => $this->audio()])->assertStatus(409);
    }

    public function test_khai_man_cau_noi_va_file_la_bi_loai(): void
    {
        $attempt = $this->begin(ToeicBlueprint::SPEAKING_WRITING);
        $base = "/en/mock/attempts/{$attempt->id}";
        $this->postJson("$base/recordings/1", ['audio' => $this->upload('<?php echo 1;')])->assertStatus(422);
        $this->post("$base/recordings/12", ['audio' => $this->audio()])->assertNotFound();
        $this->post($base, ['answers' => [1 => 'ghi-am']])->assertRedirect();
        $this->assertSame([], $attempt->refresh()->answers);
    }

    public function test_hinh_cua_de_phai_dang_nhap_moi_xem_duoc(): void
    {
        $this->exam(ToeicBlueprint::LISTENING_READING);
        $folder = storage_path('app/private/de-thi/'.self::SLUG);
        File::ensureDirectoryExists($folder);
        File::put("$folder/tranh-1.jpg", 'x');

        $this->get('/en/mock/media/'.self::SLUG.'/tranh-1.jpg')->assertOk();
        $this->get('/en/mock/media/'.self::SLUG.'/khong-co.jpg')->assertNotFound();
        auth()->logout();
        $this->get('/en/mock/media/'.self::SLUG.'/tranh-1.jpg')->assertRedirect('/login');
    }

    /** Chạy trên PDF thật nếu máy đã tải bằng `hoc:nhap-toeic`; không đưa PDF của ETS vào git. */
    public function test_doc_dung_pdf_cua_ets(): void
    {
        $folder = storage_path('app/private/nguon/toeic');
        foreach (ToeicSource::FILES as $file) {
            if (! is_file("$folder/{$file['name']}")) {
                $this->markTestSkipped('Chưa tải PDF của ETS.');
            }
        }
        $text = (new PdfReader("$folder/ets-toeic-lr.pdf"))->text();
        $papers = [
            200 => ToeicSource::listeningReading($text),
            19 => ToeicSource::speakingWriting((new PdfReader("$folder/ets-toeic-sw.pdf"))->text(), $text),
        ];
        foreach ($papers as $expected => $paper) {
            ['errors' => $errors, 'count' => $count, 'media' => $media, 'content' => $content] = MockPaper::read($paper);
            $this->assertSame([], $errors);
            $this->assertSame($expected, $count);
            $this->assertSame([], array_diff($media, array_keys(ToeicSource::LR_CROPS + ToeicSource::SW_CROPS)));
            $this->assertDoesNotMatchRegularExpression('/TOEIC® Listening|\[\d+ second|\/\//u', json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        }
    }
}
