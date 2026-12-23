<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Modules\Core\Models\UserSetting;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\MockAttempt;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Services\HskBlueprint;
use Modules\Exam\Services\MockGrader;
use Modules\Exam\Services\MockPaper;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Thi thử theo cấu trúc HSK: nhập đề, phát đề không lộ đáp án, tính giờ, chấm điểm. */
class MockExamTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->asLearner();
        $this->folder = sys_get_temp_dir().'/de-thi-'.uniqid();
        File::ensureDirectoryExists($this->folder);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->folder);
        File::deleteDirectory(public_path('de-thi/test-nhap-de'));
        parent::tearDown();
    }

    private function exam(string $level = 'HSK4'): MockExam
    {
        return MockExam::where('level_code', $level)->firstOrFail();
    }

    private function begin(?MockExam $exam = null): MockAttempt
    {
        $this->post('/zh/mock/'.($exam ?? $this->exam())->id.'/start')->assertRedirect();

        return MockAttempt::latest('id')->firstOrFail();
    }

    /** Đáp án đúng cho câu máy chấm, một câu viết bất kỳ cho bài tự chấm. */
    private function perfect(array $content): array
    {
        $answers = [];
        foreach (MockPaper::items($content) as $no => ['part' => $part, 'item' => $item]) {
            $answers[$no] = match ($part['kind']) {
                'choice' => $item['answer'],
                'hanzi' => $item['answer'][0],
                default => '我写的句子。',
            };
        }

        return $answers;
    }

    /** Đề đủ số câu của một cấp, nội dung giả. */
    private function fullPaper(string $level): array
    {
        $paper = ['slug' => 'test-nhap-de'] + MockPaper::skeleton($level);
        array_walk_recursive($paper['parts'], function (&$value) {
            $value = $value === '' ? '字' : $value;
        });

        return $paper;
    }

    private function import(array $paper): \Illuminate\Testing\PendingCommand
    {
        file_put_contents("{$this->folder}/de.json", json_encode($paper, JSON_UNESCAPED_UNICODE));

        return $this->artisan('hoc:nhap-de', ['file' => ["{$this->folder}/de.json"]]);
    }

    /** Số câu, số phút đúng như bảng ma trận đề người dùng đưa. */
    #[DataProvider('matrix')]
    public function test_cau_truc_dung_ma_tran_de(string $level, array $perSkill, int $total, int $minutes): void
    {
        $payload = HskBlueprint::payload($level);

        $this->assertSame($perSkill, array_map(fn ($s) => array_sum(array_column($s['parts'], 'count')), $payload['skills']));
        $this->assertSame($total, $payload['questionCount']);
        $this->assertSame($minutes, $payload['durationMin']);
        $this->assertSame(100, array_sum(array_column(HskBlueprint::parts($level), 'points')));
    }

    public static function matrix(): array
    {
        return [
            'HSK 3' => ['HSK3', [30, 30, 10], 70, 80],
            'HSK 4' => ['HSK4', [35, 35, 6], 76, 95],
            'HSK 5' => ['HSK5', [37, 36, 2], 75, 80],
            'HSK 6' => ['HSK6', [40, 42, 2], 84, 130],
        ];
    }

    #[DataProvider('matrix')]
    public function test_khung_de_trong_dien_xong_thi_nhap_duoc(string $level, array $perSkill, int $total, int $minutes): void
    {
        $this->import($this->fullPaper($level))->assertSuccessful();

        $exam = MockExam::where('slug', 'test-nhap-de')->firstOrFail();
        $this->assertSame($total, $exam->question_count);
        $this->assertSame($minutes, $exam->duration_min);
        $this->assertFalse($exam->is_sample);
    }

    public function test_khung_de_chua_dien_thi_bi_tu_choi(): void
    {
        $this->import(['slug' => 'test-nhap-de'] + MockPaper::skeleton('HSK3'))->assertFailed();
        $this->assertDatabaseMissing('mock_exams', ['slug' => 'test-nhap-de']);
    }

    public function test_de_sai_cau_truc_bao_loi_va_khong_ghi(): void
    {
        $paper = $this->fullPaper('HSK4');
        array_pop($paper['parts']['L1']);
        $paper['parts']['R1'][0]['items'][0]['answer'] = 'E';
        unset($paper['parts']['L2'][0]['script']);

        $this->import($paper)
            ->expectsOutputToContain('có 13 câu, cần 14 câu')
            ->expectsOutputToContain('answer phải là chữ cái từ A đến D')
            ->expectsOutputToContain('câu nghe phải có script hoặc audio')
            ->assertFailed();
        $this->assertDatabaseMissing('mock_exams', ['slug' => 'test-nhap-de']);
    }

    public function test_file_am_thanh_duoc_chep_va_giau_loi_thoai(): void
    {
        $paper = $this->fullPaper('HSK4');
        $paper['parts']['L1'][0]['audio'] = 'cau-1.mp3';
        $this->import($paper)->expectsOutputToContain('Thiếu file cau-1.mp3')->assertFailed();

        file_put_contents("{$this->folder}/cau-1.mp3", 'x');
        $this->import($paper)->assertSuccessful();
        $this->assertFileExists(public_path('de-thi/test-nhap-de/cau-1.mp3'));

        $sent = MockPaper::forCandidate(MockExam::where('slug', 'test-nhap-de')->firstOrFail()->content);
        $this->assertArrayNotHasKey('script', $sent['parts'][0]['groups'][0]);
        $this->assertArrayHasKey('script', $sent['parts'][0]['groups'][1]);
    }

    public function test_ten_file_tro_ra_ngoai_thu_muc_bi_tu_choi(): void
    {
        foreach (['../../.env', 'a/b.mp3', 'x.php'] as $name) {
            $paper = $this->fullPaper('HSK4');
            $paper['parts']['L1'][0]['audio'] = $name;
            $this->import($paper)->expectsOutputToContain('tên file không hợp lệ')->assertFailed();
        }
    }

    public function test_bon_de_mau_du_moi_phan_va_ghi_ro_la_mau(): void
    {
        $this->assertSame(HskBlueprint::levels(), MockExam::orderBy('level_code')->pluck('level_code')->all());
        $this->assertSame(0, MockExam::where('is_sample', false)->count());
    }

    public function test_dang_thi_thi_khong_thay_dap_an(): void
    {
        foreach (HskBlueprint::levels() as $level) {
            $attempt = $this->begin($this->exam($level));
            $page = $this->get("/zh/mock/attempts/{$attempt->id}")->assertOk()->viewData('page');

            $this->assertSame('Exam/MockRunner', $page['component']);
            $this->assertDoesNotMatchRegularExpression('/"(answer|sample|explain)":/', json_encode($page['props']['content']));
        }
    }

    public function test_dang_do_thi_lam_tiep_khong_mo_luot_moi(): void
    {
        $attempt = $this->begin();
        $this->patch("/zh/mock/attempts/{$attempt->id}", ['answers' => [1 => 2]])->assertRedirect();

        $this->assertSame($attempt->id, $this->begin()->id);
        $this->get("/zh/mock/attempts/{$attempt->id}")
            ->assertInertia(fn ($page) => $page->where('answers.1', 2)->etc());
    }

    public function test_diem_tuyet_doi_chi_dat_sau_khi_tu_cham_bai_viet(): void
    {
        foreach (HskBlueprint::levels() as $level) {
            $attempt = $this->begin($this->exam($level));
            $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => $this->perfect($attempt->content)])
                ->assertRedirect("/zh/mock/attempts/{$attempt->id}/report");

            $attempt->refresh();
            $this->assertNull($attempt->passed);
            $this->assertSame(100, $attempt->scores['listening']);
            $this->assertSame(100, $attempt->scores['reading']);

            $waiting = MockGrader::waiting($attempt->content, $attempt->answers, []);
            $this->patch("/zh/mock/attempts/{$attempt->id}/self-score", ['scores' => array_fill_keys($waiting, 100)]);
            $this->assertSame(300, $attempt->refresh()->total);
            $this->assertTrue($attempt->passed);
        }
    }

    /** Tổng 200 vẫn trượt vì Viết bằng 0: mỗi kỹ năng phải từ 60. */
    public function test_lech_ky_nang_thi_khong_dat_du_du_tong(): void
    {
        $attempt = $this->begin();
        $answers = array_filter($this->perfect($attempt->content), 'is_int');
        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => $answers]);

        $attempt->refresh();
        $this->assertSame(200, $attempt->total);
        $this->assertFalse($attempt->passed);
    }

    public function test_chi_tu_cham_duoc_bai_viet_da_lam(): void
    {
        $attempt = $this->begin();
        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => []]);
        $all = array_fill_keys(array_keys($this->perfect($attempt->content)), 100);
        $this->patch("/zh/mock/attempts/{$attempt->id}/self-score", ['scores' => $all]);

        $this->assertSame(0, $attempt->refresh()->total);
    }

    public function test_go_chu_han_bo_qua_dau_cau_va_khoang_trang(): void
    {
        $part = ['kind' => 'hanzi'];
        $this->assertSame(1.0, MockGrader::ratio($part, ['answer' => ['天']], ' 天。', null));
        $this->assertSame(0.0, MockGrader::ratio($part, ['answer' => ['天']], '夫', null));
    }

    public function test_het_gio_thi_nop_thay_va_khong_nhan_them_cau(): void
    {
        $attempt = $this->begin();
        $this->patch("/zh/mock/attempts/{$attempt->id}", ['answers' => [1 => 0]]);
        $this->travel($attempt->exam->duration_min + 2)->minutes();

        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => $this->perfect($attempt->content)]);

        $attempt->refresh();
        $this->assertSame([1 => 0], $attempt->answers);
        $this->assertEquals($attempt->expires_at, $attempt->finished_at);
    }

    public function test_nop_roi_khong_sua_duoc_bai(): void
    {
        $attempt = $this->begin();
        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => []]);
        $this->patch("/zh/mock/attempts/{$attempt->id}", ['answers' => $this->perfect($attempt->content)]);

        $this->assertSame([], $attempt->refresh()->answers);
        $this->assertSame(0, $attempt->total);
    }

    public function test_nhap_lai_de_khong_doi_luot_thi_cu(): void
    {
        $this->import($this->fullPaper('HSK4'))->assertSuccessful();
        $attempt = $this->begin(MockExam::where('slug', 'test-nhap-de')->firstOrFail());

        $paper = $this->fullPaper('HSK4');
        $paper['parts']['L1'][0]['items'][0]['answer'] = 'D';
        $this->import($paper)->assertSuccessful();

        $this->assertSame(0, $attempt->refresh()->content['parts'][0]['groups'][0]['items'][0]['answer']);
        $this->assertSame(1, MockExam::where('slug', 'test-nhap-de')->count());
    }

    public function test_khong_dung_duoc_vao_luot_thi_cua_nguoi_khac(): void
    {
        $attempt = $this->begin();
        $this->actingAs($this->otherLearner());

        $this->get("/zh/mock/attempts/{$attempt->id}")->assertNotFound();
        $this->get("/zh/mock/attempts/{$attempt->id}/report")->assertNotFound();
        $this->patch("/zh/mock/attempts/{$attempt->id}", ['answers' => []])->assertNotFound();
        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => []])->assertNotFound();
        $this->patch("/zh/mock/attempts/{$attempt->id}/self-score", ['scores' => [1 => 100]])->assertNotFound();
    }

    public function test_thi_thu_khong_lam_doi_cap(): void
    {
        $settings = fn () => UserSetting::where('user_id', $this->learner()->id)->firstOrFail()->level_ids;
        [$before, $exams] = [$settings(), ExamAttempt::count()];
        $attempt = $this->begin();
        $this->post("/zh/mock/attempts/{$attempt->id}", ['answers' => $this->perfect($attempt->content)]);

        $this->assertNotNull($attempt->refresh()->finished_at);
        $this->assertSame($before, $settings());
        $this->assertDatabaseCount('exam_attempts', $exams);
    }
}
