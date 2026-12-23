<?php

namespace Modules\Content\Services\Import;

/**
 * Phiên âm Anh–Mỹ từ ipa-dict (dựng trên CMUdict).
 * Bộ này ghi kiểu máy (ɹ, ɫ, ɝ, và ə cho cả âm có trọng âm), nên nắn về ký hiệu
 * mà từ điển cho người học hay dùng.
 */
class Ipa
{
    /**
     * Từ không có trong ipa-dict, và từ có nhiều cách đọc mà cách đứng đầu
     * không phải cách ứng với nghĩa đang dạy.
     */
    private const OVERRIDES = [
        'a' => 'ə', 'the' => 'ðə', 'to' => 'tu', 'and' => 'ænd', 'for' => 'fɔr', 'of' => 'ʌv',
        'footballer' => 'ˈfʊtˌbɔlər', 'half-price' => 'ˌhæfˈpraɪs', 'headteacher' => 'ˌhɛdˈtitʃər',
        'motorway' => 'ˈmoʊtərˌweɪ', 'mp3 player' => 'ˌɛm pi ˈθri ˌpleɪər', 'penfriend' => 'ˈpɛnˌfrɛnd',
        'snowboarding' => 'ˈsnoʊˌbɔrdɪŋ', 'stomachache' => 'ˈstʌməkˌeɪk', 'toothache' => 'ˈtuθˌeɪk',
        'washing-up' => 'ˌwɑʃɪŋ ˈʌp',
        // Cùng mặt chữ, khác cách đọc theo nghĩa.
        'read' => 'rid', 'reading' => 'ˈridɪŋ', 'live' => 'lɪv', 'lead' => 'lid', 'tear' => 'tɪr',
        'wind' => 'wɪnd', 'windy' => 'ˈwɪndi', 'close' => 'kloʊz', 'use' => 'juz',
        'present' => 'ˈprɛzənt', 'produce' => 'prəˈdus', 'increase' => 'ɪnˈkris', 'impress' => 'ɪmˈprɛs',
        'appropriate' => 'əˈproʊpriət', 'upset' => 'ʌpˈsɛt',
        'desert' => 'ˈdɛzərt', 'record' => 'rɪˈkɔrd', 'separate' => 'ˈsɛpərət',
        // Cách phổ biến hơn cách mà quy tắc bên dưới chọn ra.
        'again' => 'əˈɡɛn', 'against' => 'əˈɡɛnst', 'around' => 'əˈraʊnd', 'aunt' => 'ænt',
        'due' => 'du', 'during' => 'ˈdʊrɪŋ', 'museum' => 'mjuˈziəm', 'new' => 'nu', 'news' => 'nuz',
        'often' => 'ˈɔfən', 'regular' => 'ˈrɛɡjələr', 'saturday' => 'ˈsætərˌdeɪ', 'swallow' => 'ˈswɑloʊ',
        'tomato' => 'təˈmeɪˌtoʊ', 'toward' => 'təˈwɔrd', 'tube' => 'tub', 'tuesday' => 'ˈtuzˌdeɪ',
        'already' => 'ɔlˈrɛdi', 'differently' => 'ˈdɪfrəntli', 'direction' => 'dɪˈrɛkʃən',
        'elementary' => 'ˌɛləˈmɛntəri', 'information' => 'ˌɪnfərˈmeɪʃən', 'july' => 'dʒuˈlaɪ',
        'production' => 'prəˈdʌkʃən', 'your' => 'jɔr', 'yours' => 'jɔrz', 'yourself' => 'jɔrˈsɛlf',
        'umbrella' => 'əmˈbrɛlə', 'vase' => 'veɪs',
    ];

    /** @var array<string, string> */
    private array $readings = [];

    /** @param  iterable<string>  $lines */
    public function __construct(iterable $lines, array $terms)
    {
        $wanted = [];
        foreach ($terms as $term) {
            foreach (explode(' ', mb_strtolower($term)) as $part) {
                $wanted[$part] = true;
            }
        }

        foreach ($lines as $line) {
            [$word, $raw] = array_pad(explode("\t", rtrim($line, "\r\n"), 2), 2, '');
            if (isset($wanted[$word]) && preg_match_all('#/([^/]+)/#u', $raw, $m)) {
                $this->readings[$word] = self::normalize(self::pick($word, $m[1]));
            }
        }
    }

    public function find(string $term): ?string
    {
        $term = mb_strtolower($term);
        if (isset(self::OVERRIDES[$term])) {
            return '/'.self::OVERRIDES[$term].'/';
        }

        $parts = [];
        foreach (explode(' ', $term) as $part) {
            $reading = self::OVERRIDES[$part] ?? $this->readings[$part] ?? null;
            if ($reading === null) {
                return null;
            }
            $parts[] = $reading;
        }

        return '/'.implode(' ', $parts).'/';
    }

    /**
     * ipa-dict xếp các cách đọc theo bảng chữ cái chứ không theo độ phổ biến.
     * Chọn cách đọc rõ nhất: không nuốt t/d (next chứ không nex'), giữ ɔ ở những chữ
     * vốn đọc ɔ (walk, soft), và ɪ thay vì ə ở âm tiết nhẹ (ticket, before).
     *
     * @param  list<string>  $variants
     */
    private static function pick(string $word, array $variants): string
    {
        $wantsOpenO = preg_match('/a[lwu]|o[fs]|og$|(^|f)or/', $word) === 1;

        $score = fn (string $ipa) => [
            2 * substr_count($ipa, 't') + substr_count($ipa, 'd'),
            $wantsOpenO ? substr_count($ipa, 'ɔ') : -substr_count($ipa, 'ɔ'),
            // Không có dấu trọng âm là dạng đọc lướt của từ một âm tiết (good thành gid): bỏ.
            preg_match('/[ˈˌ]/u', $ipa)
                ? preg_match_all('/(?<![aeɔ])ɪ/u', preg_replace('/[ˈˌ][^aeiouæɑɔəɛɝɪʊˈˌ]*.ɪ?/u', '', $ipa))
                : 0,
        ];

        $best = $variants[0];
        foreach ($variants as $variant) {
            if ($score($variant) > $score($best)) {
                $best = $variant;
            }
        }

        return $best;
    }

    private static function normalize(string $ipa): string
    {
        $ipa = str_replace(['ɫ', 'ɹ', 'hw'], ['l', 'r', 'w'], $ipa);
        // Âm tiết có trọng âm: ə đọc là ʌ (cup), ɝ đọc là ɜr (bird).
        $ipa = preg_replace('/([ˈˌ][^aeiouæɑɔəɛɝɪʊˈˌ]*)ə/u', '$1ʌ', $ipa);
        $ipa = preg_replace('/([ˈˌ][^aeiouæɑɔəɛɝɪʊʌˈˌ]*)ɝ/u', '$1ɜr', $ipa);
        $ipa = str_replace('ɝ', 'ər', $ipa);

        // Từ một âm tiết thì dấu trọng âm thừa.
        return preg_match_all('/[aeiouæɑɔəɛɜɪʊʌ]+/u', $ipa) === 1 ? str_replace(['ˈ', 'ˌ'], '', $ipa) : $ipa;
    }
}
