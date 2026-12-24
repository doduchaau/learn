<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/** Đóng gói ở "máy cũ", mở ở "máy mới": hai thư mục và hai file SQLite riêng. */
class GoiDuLieuTest extends TestCase
{
    private const KEY = 'khoa-thu-nghiem-du-dai-123';

    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->folder = str_replace('\\', '/', sys_get_temp_dir()).'/goi-'.uniqid();
        foreach (['cu', 'moi'] as $machine) {
            File::ensureDirectoryExists("{$this->folder}/$machine");
            touch("{$this->folder}/$machine/hoc.sqlite");
        }
        config([
            'core.pack.path' => "{$this->folder}/goi",
            'core.pack.key' => self::KEY,
            'core.backup.path' => "{$this->folder}/sao-luu",
            'core.backup.copy_to' => null,
        ]);
        foreach (['moi', 'cu'] as $machine) {
            $this->on($machine);
            $this->artisan('migrate')->assertSuccessful();
        }
        $this->study('2026-12-20 08:00:00');
        $this->store('cu', 'de-thi/de-a/cau-1.mp3', 'băng nghe');
        $this->store('cu', 'nguon/toeic-2026/giai-thich/de-01.txt', 'lời giải');
        $this->store('cu', 'nguon/toeic-2026/ocr/trang-1.png', 'ảnh trang sách');
    }

    protected function tearDown(): void
    {
        DB::purge('may');
        File::deleteDirectory($this->folder);
        parent::tearDown();
    }

    public function test_may_moi_mo_goi_la_co_du_de_bang_nghe_va_tien_do_hoc(): void
    {
        DB::table('sessions')->insert(['id' => 'phien-may-cu', 'payload' => '', 'last_activity' => 1]);
        $this->artisan('hoc:dong-goi')->assertSuccessful();

        $this->on('moi');
        $this->artisan('hoc:mo-goi')->assertSuccessful();

        $this->assertSame('băng nghe', file_get_contents("{$this->folder}/moi/de-thi/de-a/cau-1.mp3"));
        $this->assertSame('lời giải', file_get_contents("{$this->folder}/moi/nguon/toeic-2026/giai-thich/de-01.txt"));
        $this->assertFileDoesNotExist("{$this->folder}/moi/nguon/toeic-2026/ocr/trang-1.png");
        $this->assertSame(['2026-12-20 08:00:00'], $this->studied());
        $this->assertSame(0, DB::table('sessions')->count());
    }

    public function test_goi_khong_lo_noi_dung_va_khong_doi_khi_du_lieu_khong_doi(): void
    {
        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $before = $this->packs();
        $this->assertCount(3, $before);
        foreach ($before as $content) {
            $this->assertStringNotContainsString('băng nghe', $content);
            $this->assertStringNotContainsString('cau-1.mp3', $content);
        }

        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $this->assertSame($before, $this->packs());
    }

    public function test_sai_khoa_hoac_goi_hong_thi_khong_dong_vao_du_lieu(): void
    {
        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $this->on('moi');

        config(['core.pack.key' => 'mot-khoa-khac-cung-du-dai']);
        $this->artisan('hoc:mo-goi')->expectsOutputToContain('sai khoá')->assertFailed();

        config(['core.pack.key' => self::KEY]);
        $file = "{$this->folder}/goi/de-thi-de-a.goi";
        $content = file_get_contents($file);
        $content[strlen($content) - 1] = chr(ord($content[strlen($content) - 1]) ^ 1);
        file_put_contents($file, $content);
        $this->artisan('hoc:mo-goi')->assertFailed();

        $this->assertDirectoryDoesNotExist("{$this->folder}/moi/de-thi");
    }

    public function test_du_lieu_hoc_moi_hon_khong_bi_ghi_de_o_ca_hai_chieu(): void
    {
        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $this->on('moi');
        $this->study('2026-12-25 08:00:00');

        $this->artisan('hoc:mo-goi')->expectsOutputToContain('giữ dữ liệu trên máy này')->assertSuccessful();
        $this->assertSame(['2026-12-25 08:00:00'], $this->studied());

        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $this->on('cu');
        $this->artisan('hoc:dong-goi')->expectsOutputToContain('mới hơn máy này')->assertFailed();

        $this->artisan('hoc:mo-goi')->assertSuccessful();
        $this->assertSame(['2026-12-25 08:00:00'], $this->studied());
        $this->assertCount(1, File::glob("{$this->folder}/sao-luu/*.gz"));
    }

    public function test_file_da_sua_tren_may_chi_bi_thay_khi_cho_phep(): void
    {
        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $lesson = "{$this->folder}/cu/nguon/toeic-2026/giai-thich/de-01.txt";
        file_put_contents($lesson, 'đang sửa dở');

        $this->artisan('hoc:mo-goi')->assertSuccessful();
        $this->assertSame('đang sửa dở', file_get_contents($lesson));

        $this->artisan('hoc:mo-goi --ghi-de')->assertSuccessful();
        $this->assertSame('lời giải', file_get_contents($lesson));
    }

    public function test_tu_tao_khoa_va_may_moi_hoi_khoa_mot_lan(): void
    {
        $this->app->useEnvironmentPath($this->folder);
        file_put_contents("{$this->folder}/.env", "APP_NAME=Hoc\n");
        config(['core.pack.key' => null]);
        $this->artisan('hoc:dong-goi')->assertSuccessful();
        $key = config('core.pack.key');
        $this->assertStringContainsString("GOI_KHOA=\"$key\"", file_get_contents("{$this->folder}/.env"));

        $this->on('moi');
        config(['core.pack.key' => null]);
        file_put_contents("{$this->folder}/.env", "APP_NAME=Hoc\nGOI_KHOA=\n");
        $this->artisan('hoc:mo-goi')->expectsQuestion('Khoá gói dữ liệu (dòng GOI_KHOA trong .env ở máy cũ)', $key)->assertSuccessful();
        $this->assertSame("APP_NAME=Hoc\nGOI_KHOA=\"$key\"\n", file_get_contents("{$this->folder}/.env"));
    }

    private function on(string $machine): void
    {
        DB::purge('may');
        config([
            'database.connections.may' => ['driver' => 'sqlite', 'database' => "{$this->folder}/$machine/hoc.sqlite", 'prefix' => ''],
            'database.default' => 'may',
            'core.pack.root' => "{$this->folder}/$machine",
        ]);
    }

    private function study(string $time): void
    {
        DB::table('review_logs')->insert([
            'card_id' => 1, 'user_id' => 1, 'language' => 'en', 'rating' => 'good', 'reviewed_at' => $time,
        ]);
    }

    /** @return list<string> */
    private function studied(): array
    {
        return DB::table('review_logs')->pluck('reviewed_at')->all();
    }

    private function store(string $machine, string $file, string $content): void
    {
        File::ensureDirectoryExists(dirname("{$this->folder}/$machine/$file"));
        file_put_contents("{$this->folder}/$machine/$file", $content);
    }

    /** @return array<string, string> */
    private function packs(): array
    {
        return collect(File::glob("{$this->folder}/goi/*.goi"))->mapWithKeys(fn ($file) => [basename($file) => file_get_contents($file)])->all();
    }
}
