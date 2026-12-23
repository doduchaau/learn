<?php

namespace Modules\Exam\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Modules\Exam\Services\PdfReader;
use Modules\Exam\Services\ToeicSource;
use RuntimeException;

/**
 * Tải hai tài liệu TOEIC miễn phí của ETS về máy rồi dựng thành đề thi thử.
 * Đề là tài sản của ETS, chỉ dùng để tự ôn: file và hình nằm trong storage/app/private, không đưa vào git.
 */
class NhapToeic extends Command
{
    protected $signature = 'hoc:nhap-toeic
        {--am-thanh= : File mp3 phần Nghe của đề này; không có thì máy đọc lời thoại}';

    protected $description = 'Tải và nhập đề TOEIC bốn kỹ năng từ tài liệu miễn phí của ETS';

    public function handle(): int
    {
        $folder = storage_path('app/private/nguon/toeic');
        File::ensureDirectoryExists($folder);

        try {
            $listening = new PdfReader($this->download('lr', $folder));
            $speaking = new PdfReader($this->download('sw', $folder));
            $listeningText = $listening->text();
            $papers = [
                ToeicSource::listeningReading($listeningText),
                ToeicSource::speakingWriting($speaking->text(), $listeningText),
            ];
            $this->line('Đang cắt hình từ PDF…');
            $listening->crop(ToeicSource::LR_CROPS, $folder);
            $speaking->crop(ToeicSource::SW_CROPS, $folder);

            if ($audio = $this->option('am-thanh')) {
                if (! is_file($audio) || strtolower(pathinfo($audio, PATHINFO_EXTENSION)) !== 'mp3') {
                    throw new RuntimeException("Không thấy file mp3 $audio.");
                }
                File::copy($audio, "$folder/phan-nghe.mp3");
                $papers[0]['audio'] = 'phan-nghe.mp3';
            }
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $files = [];
        foreach ($papers as $paper) {
            $files[] = $file = "$folder/{$paper['slug']}.json";
            File::put($file, json_encode($paper, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        }

        return $this->call('hoc:nhap-de', ['file' => $files]);
    }

    private function download(string $key, string $folder): string
    {
        ['name' => $name, 'url' => $url, 'sha256' => $hash] = ToeicSource::FILES[$key];
        $path = "$folder/$name";
        if (! is_file($path)) {
            $this->line("Đang tải $url");
            $response = Http::timeout(120)->get($url);
            if ($response->failed()) {
                throw new RuntimeException("Không tải được $url (mã {$response->status()}).");
            }
            File::put($path, $response->body());
        }
        if (hash_file('sha256', $path) !== $hash) {
            throw new RuntimeException("$path khác bản đã kiểm tra. Xoá file để tải lại; nếu vẫn báo lỗi thì ETS đã đổi tài liệu.");
        }

        return $path;
    }
}
