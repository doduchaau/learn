<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Modules\Content\Models\Level;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;
use Modules\Review\Models\Card;
use Tests\TestCase;

/** Lệnh nhập từ vựng thật, chạy trên bản nguồn rút gọn ở tests/fixtures/nguon. */
class NhapTuTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private function import(string $language, ?string $upTo = null): void
    {
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => $language, '--cap' => $upTo ?? ($language === 'zh' ? 'HSK2' : null), '--thu-muc' => base_path('tests/fixtures/nguon')])
            ->assertSuccessful();
    }

    private function word(string $term): Word
    {
        return Word::where('term', $term)->firstOrFail();
    }

    public function test_nhap_du_danh_sach_hsk_1_2(): void
    {
        $this->import('zh');

        // 500 mục của đề cương, gộp ba cặp đồng tự (点, 过, 花) còn 497 mặt chữ.
        $this->assertSame(497, Word::where('source', 'like', 'HSK 3.0%')->count());
        $this->assertSame('ài', $this->word('爱')->reading);
        $this->assertNull($this->word('爱')->reviewed_at);
    }

    public function test_nghia_tieng_anh_khop_dung_cach_doc(): void
    {
        $this->import('zh');

        $this->assertSame('愛', $this->word('爱')->extra['traditional']);
        // Bỏ mục họ người và phần lượng từ trong ngoặc.
        $this->assertSame('flower; blossom; to spend (money, time)', $this->word('花')->meaning_en);
        // Biến điệu (bú), âm r cuối, ü: vẫn phải khớp.
        $this->assertSame("you're welcome", $this->word('不客气')->meaning_en);
        $this->assertSame('fun', $this->word('好玩儿')->meaning_en);
        $this->assertSame('daughter', $this->word('女儿')->meaning_en);
        $this->assertSame('surname and given name; full name', $this->word('姓名')->meaning_en);
    }

    public function test_tu_tieng_anh_gop_tu_loai_bien_the_va_hoa_thuong(): void
    {
        $this->import('en');

        $color = $this->word('color');
        $this->assertSame('/ˈkʌlər/', $color->reading);
        $this->assertSame(['colour'], $color->extra['variants']);
        $this->assertSame('/nɛkst/', $this->word('next')->reading);

        $this->assertSame(1, Word::language('en')->whereRaw("lower(term) = 'may'")->count());
        $this->assertSame('trợ động từ, danh từ', $this->word('may')->extra['pos']);

        $this->assertFalse(Word::where('term', "'m")->exists());
        $this->assertSame('B1', $this->word('abandon')->level->code);
        $this->assertSame('Octanove', $this->word('cloak')->source);
        $this->assertSame(4, Level::where('code', 'A1')->value('vocab_total'));
    }

    public function test_nhap_lai_khong_mat_nghia_da_duyet_va_lich_on(): void
    {
        $this->import('zh');
        $word = $this->word('爱');
        $word->update(['meaning_vi' => 'yêu thương', 'reviewed_at' => '2026-12-20']);
        $cards = Card::orderBy('id')->get(['id', 'word_id', 'state'])->toArray();
        $total = Word::count();

        $this->import('zh');

        $word->refresh();
        $this->assertSame('yêu thương', $word->meaning_vi);
        $this->assertSame('2026-12-20', $word->reviewed_at->toDateString());
        $this->assertSame($total, Word::count());
        $this->assertSame($cards, Card::orderBy('id')->get(['id', 'word_id', 'state'])->toArray());
    }

    public function test_nhap_du_sau_cap_hsk_kem_cau_tatoeba(): void
    {
        $existing = $this->word('学习')->only(['id', 'stage', 'meaning_vi']);
        $this->import('zh', 'HSK6');

        $counts = Word::where('words.language', 'zh')->join('levels', 'levels.id', 'words.level_id')->groupBy('code')
            ->selectRaw('code, count(*) as n')->pluck('n', 'code');
        foreach (['HSK3' => 450, 'HSK4' => 900, 'HSK5' => 1500, 'HSK6' => 1600] as $code => $atLeast) {
            $this->assertGreaterThan($atLeast, $counts[$code]);
        }
        $this->assertSame($existing, $this->word('学习')->only(['id', 'stage', 'meaning_vi']));

        // Không sót nghĩa có chữ Hán hay chú thích của từ điển.
        $this->assertSame(0, Word::language('zh')->where('source', 'like', 'HSK 3.0%')
            ->where(fn ($q) => $q->where('meaning_vi', '')->orWhere('meaning_vi', 'like', '%LT:%'))->count());

        // Từ hay gặp học trước: chặng đầu của HSK 3 phải thông dụng hơn chặng cuối.
        $rank = fn (int $stage) => Word::where('level_id', $this->word('世界')->level_id)->where('stage', $stage)->avg('frequency_rank');
        $this->assertLessThan($rank(5), $rank(1));

        $sentence = Sentence::language('zh')->where('key', 'like', 'tatoeba:%')->firstOrFail();
        $this->assertMatchesRegularExpression('/^Tatoeba #\d+/', $sentence->source);
        $this->assertStringContainsString($sentence->word->term, $sentence->text);
        $this->assertSame($sentence->text, implode('', $sentence->chunks));
    }

    public function test_nhap_lai_khong_nhan_doi_cau(): void
    {
        $this->import('zh');
        $before = Sentence::orderBy('id')->get(['id', 'text', 'translation_vi', 'key'])->toArray();

        $this->import('zh');

        $this->assertSame($before, Sentence::orderBy('id')->get(['id', 'text', 'translation_vi', 'key'])->toArray());
    }

    public function test_cap_khong_co_thi_bao_loi(): void
    {
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--cap' => 'B1'])->assertFailed();
    }

    public function test_thieu_file_nguon_thi_bao_ro(): void
    {
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--thu-muc' => base_path('tests/khong-co')])
            ->expectsOutputToContain('--tai')
            ->assertFailed();
    }

    public function test_tai_nguon_ve_roi_nhap(): void
    {
        $folder = sys_get_temp_dir().'/nguon-'.uniqid();
        Http::fake(['www.mdbg.net/*' => Http::response(file_get_contents(base_path('tests/fixtures/nguon/cedict.txt.gz')))]);

        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--cap' => 'HSK1', '--tai' => true, '--thu-muc' => $folder])->assertSuccessful();

        $this->assertFileExists("$folder/cedict.txt.gz");
        $this->assertSame('愛', $this->word('爱')->extra['traditional']);

        unlink("$folder/cedict.txt.gz");
        rmdir($folder);
    }

    public function test_tai_hong_thi_dung_lai_khong_nhap(): void
    {
        Http::fake(['*' => Http::response('', 503)]);
        $total = Word::count();

        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'zh', '--tai' => true, '--thu-muc' => sys_get_temp_dir()])
            ->expectsOutputToContain('503')
            ->assertFailed();

        $this->assertSame($total, Word::count());
    }

    public function test_ngon_ngu_la_bi_tu_choi(): void
    {
        $this->artisan('hoc:nhap-tu', ['ngon-ngu' => 'fr'])->assertFailed();
    }
}
