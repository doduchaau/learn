<?php

namespace Modules\Core\Console;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Modules\Core\Models\UserSetting;

/**
 * Tạo hoặc đổi mật khẩu một tài khoản người học.
 * Web chỉ dùng trong nhà nên không mở đăng ký; thêm người bằng lệnh này.
 */
class TaoNguoiHoc extends Command
{
    protected $signature = 'hoc:nguoi-dung
        {email? : Email đăng nhập}
        {--name= : Tên hiển thị}
        {--password= : Mật khẩu (bỏ trống thì lệnh sẽ hỏi)}';

    protected $description = 'Tạo tài khoản người học, hoặc đổi mật khẩu nếu email đã có';

    public function handle(): int
    {
        $email = $this->argument('email') ?: $this->ask('Email đăng nhập');
        $existing = User::where('email', $email)->first();

        $name = $this->option('name') ?: ($existing->name ?? $this->ask('Tên hiển thị'));
        $password = $this->option('password') ?: $this->secret('Mật khẩu (ít nhất 8 ký tự)');

        $check = Validator::make(
            ['email' => $email, 'name' => $name, 'password' => $password],
            [
                'email' => ['required', 'email'],
                'name' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', 'min:8'],
            ],
        );

        if ($check->fails()) {
            foreach ($check->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $user = User::updateOrCreate(
            ['email' => $email],
            ['name' => $name, 'password' => Hash::make($password)],
        );

        UserSetting::firstOrCreate(['user_id' => $user->id], UserSetting::defaults($user->id));

        $this->info($existing ? "Da doi mat khau cho $email." : "Da tao tai khoan $email.");

        return self::SUCCESS;
    }
}
