<?php

namespace Modules\Exam\Services;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;
use Symfony\Component\Process\ExecutableFinder;

/** Lấy chữ và cắt hình từ một file PDF: `pdftotext` cho phần chữ, bộ đọc PDF của Windows cho phần hình. */
class PdfReader
{
    private const WIDTH = 1400;

    public function __construct(private string $pdf) {}

    /** Chữ theo thứ tự ghi trong file, đã bỏ các kiểu nháy cong để so khớp cho dễ. */
    public function text(): string
    {
        $program = $this->program();
        $result = Process::timeout(60)->run([$program, '-raw', '-enc', 'UTF-8', $this->pdf, '-']);
        if ($result->failed()) {
            throw new RuntimeException("Không chạy được pdftotext ($program). Chương trình này đi kèm Git for Windows; "
                .'đặt đường dẫn đầy đủ vào PDFTOTEXT_PATH trong .env.');
        }

        return strtr($result->output(), ["\r" => '', "\f" => "\n", '’' => "'", '‘' => "'", '“' => '"', '”' => '"', "\u{AD}" => '-']);
    }

    /** Git for Windows có kèm pdftotext nhưng chỉ Git Bash thấy; tìm theo nơi cài Git để PowerShell cũng chạy được. */
    private function program(): string
    {
        $program = config('exam.pdftotext');
        $finder = new ExecutableFinder;
        $git = $finder->find('git');

        return $finder->find($program, $program, $git === null ? [] : [
            dirname($git, 2).'/mingw64/bin', dirname($git, 3).'/mingw64/bin',
        ]);
    }

    /**
     * Cắt hình ra file JPEG.
     *
     * @param  array<string, array{int, float, float, float, float}>  $crops  tên file => [trang, trái, trên, phải, dưới], tính theo % khổ trang
     */
    public function crop(array $crops, string $folder): void
    {
        if (PHP_OS_FAMILY !== 'Windows' || ! extension_loaded('gd')) {
            throw new RuntimeException('Cắt hình từ PDF cần Windows 10 trở lên và phần mở rộng gd của PHP.');
        }
        File::ensureDirectoryExists($folder);
        $temporary = $folder.'/trang';
        File::ensureDirectoryExists($temporary);
        $pages = array_values(array_unique(array_column($crops, 0)));

        try {
            $result = Process::timeout(180)->run([
                'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', dirname(__DIR__, 2).'/resources/scripts/pdf-sang-anh.ps1',
                '-Pdf', str_replace('/', '\\', realpath($this->pdf)), '-OutDir', str_replace('/', '\\', realpath($temporary)),
                '-Pages', implode(',', $pages), '-Width', (string) self::WIDTH,
            ]);
            if ($result->failed()) {
                throw new RuntimeException('Không dựng được trang PDF thành ảnh: '.trim($result->errorOutput()));
            }
            foreach ($pages as $page) {
                $source = imagecreatefrompng("$temporary/trang-$page.png");
                [$width, $height] = [imagesx($source), imagesy($source)];
                foreach ($crops as $name => [$on, $left, $top, $right, $bottom]) {
                    if ($on === $page) {
                        $piece = imagecrop($source, [
                            'x' => (int) round($left / 100 * $width), 'y' => (int) round($top / 100 * $height),
                            'width' => (int) round(($right - $left) / 100 * $width), 'height' => (int) round(($bottom - $top) / 100 * $height),
                        ]);
                        imagejpeg($piece, "$folder/$name", 88);
                    }
                }
            }
        } finally {
            File::deleteDirectory($temporary);
        }
    }
}
