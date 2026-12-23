<?php

/*
 * Cấu hình Inertia cho dự án nhiều module.
 * Tên trang có dạng "<Module>/<Trang>" và nằm ở Modules/<Module>/resources/js/pages/<Trang>.tsx,
 * không khớp cách Inertia dò file mặc định, nên tắt phần dò đó và tự kiểm bằng test riêng
 * (xem tests/Feature/InertiaPagesExistTest.php).
 */

return [

    'ssr' => [
        'enabled' => false,
    ],

    'pages' => [

        'ensure_pages_exist' => false,

        'paths' => [
            base_path('Modules'),
        ],

        'extensions' => ['tsx', 'ts'],

    ],

    'testing' => [

        'ensure_pages_exist' => false,

    ],

    'expose_shared_prop_keys' => true,

    'store_previous_url' => false,

];
