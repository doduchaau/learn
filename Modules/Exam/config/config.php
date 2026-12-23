<?php

return [
    'name' => 'Exam',

    // Chương trình tách chữ từ PDF, dùng cho lệnh hoc:nhap-toeic. Git for Windows có sẵn trong mingw64/bin.
    'pdftotext' => env('PDFTOTEXT_PATH', 'pdftotext'),

    // Nơi giữ bản ghi âm bài nói. Test trỏ sang thư mục tạm để không đụng bản ghi thật.
    'recordings' => storage_path('app/private/ghi-am'),
];
