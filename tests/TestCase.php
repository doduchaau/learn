<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // CI tách job PHP và JS: bỏ qua Vite manifest khi chạy test Laravel.
        $this->withoutVite();
    }

    /** Tài khoản học thử mà seeder tạo sẵn — mọi dữ liệu mẫu gắn vào người này. */
    protected function learner(): User
    {
        return User::where('email', CoreDatabaseSeeder::DEMO_EMAIL)->firstOrFail();
    }

    /** Tài khoản thứ hai, để kiểm tra hai người không thấy dữ liệu của nhau. */
    protected function otherLearner(): User
    {
        return User::where('email', CoreDatabaseSeeder::SECOND_EMAIL)->firstOrFail();
    }

    /** Hầu hết test chạy dưới danh nghĩa người học chính. */
    protected function asLearner(): static
    {
        $this->actingAs($this->learner());

        return $this;
    }
}
