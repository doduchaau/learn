<?php

namespace Modules\Core\Services;

use Illuminate\Support\Facades\File;
use RuntimeException;
use ZipArchive;

/**
 * Gói dữ liệu mã hoá (AES-256-GCM) để đi theo git: nội dung sách và dữ liệu học không được lộ dù repo công khai.
 * File gồm: nhãn, dấu nội dung 32 byte, nonce 12 byte, tag 16 byte, rồi file zip đã mã hoá.
 */
class DataPack
{
    private const MAGIC = 'HOCGOI1';

    private const HEADER = 67;

    private const MIN_KEY_LENGTH = 20;

    private string $secret;

    public function __construct(string $key)
    {
        if (strlen($key) < self::MIN_KEY_LENGTH) {
            throw new RuntimeException('Khoá gói dữ liệu phải dài ít nhất '.self::MIN_KEY_LENGTH.' ký tự.');
        }
        $this->secret = hash_pbkdf2('sha256', $key, 'hoc-goi-v1', 200_000, 32, true);
    }

    /**
     * Ghi gói, trừ khi gói đang có đã đúng nội dung này: mã hoá lại là git phải chứa thêm một bản.
     *
     * @param  array<string, string>  $files  tên trong gói => đường dẫn thật
     */
    public function write(string $target, array $files): bool
    {
        ksort($files);
        $fingerprint = $this->fingerprint($files);
        if ($this->storedFingerprint($target) === $fingerprint) {
            return false;
        }

        $nonce = random_bytes(12);
        $header = self::MAGIC.$fingerprint;
        $cipher = openssl_encrypt($this->zip($files), 'aes-256-gcm', $this->secret, OPENSSL_RAW_DATA, $nonce, $tag, $header);
        if ($cipher === false) {
            throw new RuntimeException("Không mã hoá được $target.");
        }

        File::ensureDirectoryExists(dirname($target));
        $data = $header.$nonce.$tag.$cipher;
        if (file_put_contents("$target.tam", $data) !== strlen($data) || ! rename("$target.tam", $target)) {
            File::delete("$target.tam");
            throw new RuntimeException("Không ghi được $target.");
        }

        return true;
    }

    /**
     * Mở gói ra một thư mục tạm trống. Sai khoá hoặc file hỏng một byte cũng báo lỗi, không trả nội dung dở.
     *
     * @return list<string> tên các file đã mở
     */
    public function extract(string $source, string $folder): array
    {
        $data = (string) file_get_contents($source);
        $header = substr($data, 0, strlen(self::MAGIC) + 32);
        if (! str_starts_with($header, self::MAGIC) || strlen($data) <= self::HEADER) {
            throw new RuntimeException(basename($source).' không phải gói dữ liệu, có thể tải về thiếu.');
        }
        $plain = openssl_decrypt(
            substr($data, self::HEADER), 'aes-256-gcm', $this->secret, OPENSSL_RAW_DATA,
            substr($data, strlen($header), 12), substr($data, strlen($header) + 12, 16), $header,
        );
        if ($plain === false) {
            throw new RuntimeException('Không mở được '.basename($source).': sai khoá hoặc file hỏng.');
        }

        File::ensureDirectoryExists($folder);
        $temporary = "$folder/.goi.zip";
        file_put_contents($temporary, $plain);
        $zip = new ZipArchive;
        try {
            if ($zip->open($temporary) !== true) {
                throw new RuntimeException('Ruột gói '.basename($source).' hỏng.');
            }
            $names = array_map(fn (int $i) => $zip->getNameIndex($i), range(0, $zip->numFiles - 1));
            $extracted = $zip->extractTo($folder);
            $zip->close();
            if (! $extracted) {
                throw new RuntimeException('Không giải nén được '.basename($source).'.');
            }
        } finally {
            File::delete($temporary);
        }

        return $names;
    }

    /** Các file trên máy đã đúng như trong gói chưa. */
    public function matches(string $source, array $files): bool
    {
        ksort($files);

        return $files !== [] && $this->storedFingerprint($source) === $this->fingerprint($files);
    }

    private function storedFingerprint(string $file): ?string
    {
        if (! is_file($file)) {
            return null;
        }
        $header = (string) file_get_contents($file, length: strlen(self::MAGIC) + 32);

        return str_starts_with($header, self::MAGIC) ? substr($header, strlen(self::MAGIC)) : null;
    }

    /** Có khoá trong dấu, nên người ngoài không dò được gói chứa file nào. */
    private function fingerprint(array $files): string
    {
        $lines = array_map(fn (string $name, string $path) => $name."\0".hash_file('sha256', $path), array_keys($files), $files);

        return hash_hmac('sha256', implode("\n", $lines), $this->secret, true);
    }

    private function zip(array $files): string
    {
        $temporary = tempnam(sys_get_temp_dir(), 'goi');
        $zip = new ZipArchive;
        $zip->open($temporary, ZipArchive::OVERWRITE);
        foreach ($files as $name => $path) {
            $zip->addFile($path, $name);
            // Mp3 và jpg nén rồi, nén nữa chỉ tốn giờ.
            if (preg_match('/\.(mp3|jpe?g|png|webm)$/i', $name)) {
                $zip->setCompressionName($name, ZipArchive::CM_STORE);
            }
        }
        try {
            if (! $zip->close()) {
                throw new RuntimeException('Không nén được gói dữ liệu.');
            }

            return file_get_contents($temporary);
        } finally {
            File::delete($temporary);
        }
    }
}
