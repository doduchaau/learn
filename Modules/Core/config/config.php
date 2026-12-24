<?php

return [
    'name' => 'Core',

    // Sao lưu hằng đêm (`php artisan hoc:sao-luu`).
    'backup' => [
        'path' => env('BACKUP_PATH') ?: storage_path('app/private/sao-luu'),
        // Chép thêm một bản sang ổ khác, thư mục đồng bộ hoặc máy khác; bỏ trống thì thôi.
        'copy_to' => env('BACKUP_COPY_PATH'),
        'keep' => (int) env('BACKUP_KEEP', 14),
        'mysqldump' => env('MYSQLDUMP_PATH', 'mysqldump'),
        // Tham số thêm cho mysqldump, cách nhau bằng dấu cách.
        'mysqldump_options' => env('MYSQLDUMP_OPTIONS', ''),
    ],

    // Gói dữ liệu mã hoá đi theo git (`hoc:dong-goi`, `hoc:mo-goi`).
    'pack' => [
        'path' => database_path('goi'),
        'root' => storage_path('app/private'),
        'key' => env('GOI_KHOA'),
    ],
];
