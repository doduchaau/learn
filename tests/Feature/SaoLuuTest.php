<?php

namespace Tests\Feature;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use PDO;
use Tests\TestCase;

/** Sao lưu chạy trên một file SQLite riêng, vì `:memory:` nằm trong transaction của test khác. */
class SaoLuuTest extends TestCase
{
    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->folder = sys_get_temp_dir().'/sao-luu-'.uniqid();
        File::ensureDirectoryExists($this->folder);
        touch("{$this->folder}/goc.sqlite");
        config([
            'database.connections.goc' => ['driver' => 'sqlite', 'database' => "{$this->folder}/goc.sqlite", 'prefix' => ''],
            'database.default' => 'goc',
            'core.backup.path' => "{$this->folder}/chinh",
            'core.backup.copy_to' => "{$this->folder}/phu",
            'core.backup.keep' => 2,
        ]);
        DB::statement('create table tu (chu text)');
        DB::table('tu')->insert(['chu' => '学习']);
    }

    protected function tearDown(): void
    {
        DB::purge('goc');
        File::deleteDirectory($this->folder);
        parent::tearDown();
    }

    public function test_ban_sao_luu_mo_lai_duoc_va_chi_giu_cac_ban_moi_nhat(): void
    {
        foreach (['2026-12-20', '2026-12-21', '2026-12-22'] as $day) {
            $this->travelTo("$day 02:00:00");
            $this->artisan('hoc:sao-luu')->assertSuccessful();
        }

        foreach (['chinh', 'phu'] as $place) {
            $this->assertSame(
                ['hoc-2026-12-21-020000.sqlite.gz', 'hoc-2026-12-22-020000.sqlite.gz'],
                array_map('basename', File::glob("{$this->folder}/$place/*")),
            );
        }

        file_put_contents("{$this->folder}/lai.sqlite", gzdecode(file_get_contents("{$this->folder}/phu/hoc-2026-12-22-020000.sqlite.gz")));
        $restored = new PDO("sqlite:{$this->folder}/lai.sqlite");
        $this->assertSame('学习', $restored->query('select chu from tu')->fetchColumn());
        $restored = null;
    }

    public function test_khong_chep_duoc_ban_phu_thi_bao_loi(): void
    {
        // Đường dẫn trỏ vào một file chứ không phải thư mục.
        config(['core.backup.copy_to' => "{$this->folder}/goc.sqlite"]);

        $this->artisan('hoc:sao-luu')->assertFailed();
    }

    public function test_lich_chay_moi_dem(): void
    {
        $event = collect(app(Schedule::class)->events())->first(fn ($event) => str_contains($event->command, 'hoc:sao-luu'));

        $this->assertSame('0 2 * * *', $event?->expression);
    }
}
