<?php

namespace Modules\Core\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Modules\Core\Models\UserSetting;

/**
 * Hai tài khoản học thử, kèm cài đặt mặc định (B6: web dùng cho hai người).
 * Không có đăng ký công khai; thêm người thật bằng `php artisan hoc:nguoi-dung`.
 */
class CoreDatabaseSeeder extends Seeder
{
    public const DEMO_EMAIL = 'admin@gmail.com';

    public const SECOND_EMAIL = 'user@gmail.com';

    public const DEMO_PASSWORD = '123456';

    public function run(): void
    {
        foreach ([[self::DEMO_EMAIL, 'Học viên'], [self::SECOND_EMAIL, 'Người thân']] as [$email, $name]) {
            $user = User::updateOrCreate(
                ['email' => $email],
                ['name' => $name, 'password' => Hash::make(self::DEMO_PASSWORD)],
            );

            UserSetting::updateOrCreate(['user_id' => $user->id], UserSetting::defaults($user->id));
        }
    }
}
