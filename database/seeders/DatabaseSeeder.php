<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Modules\Content\Database\Seeders\ContentDatabaseSeeder;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;
use Modules\Exam\Database\Seeders\ExamDatabaseSeeder;
use Modules\Practice\Database\Seeders\PracticeDatabaseSeeder;
use Modules\Review\Database\Seeders\ReviewDatabaseSeeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Thứ tự có ràng buộc: nội dung và tài khoản trước, rồi mới tới dữ liệu của người học.
        $this->call([
            ContentDatabaseSeeder::class,
            CoreDatabaseSeeder::class,
            ReviewDatabaseSeeder::class,
            PracticeDatabaseSeeder::class,
            ExamDatabaseSeeder::class,
        ]);
    }
}
