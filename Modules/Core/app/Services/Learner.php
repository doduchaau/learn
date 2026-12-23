<?php

namespace Modules\Core\Services;

use App\Models\User;
use Modules\Core\Models\UserSetting;

/**
 * Người học hiện tại.
 * Mọi route học đều qua middleware `auth`, nên tới đây chắc chắn đã đăng nhập;
 * controller chỉ cần hỏi lớp này, không ai gọi thẳng `auth()` nữa.
 */
class Learner
{
    public static function current(): User
    {
        $user = auth()->user();
        abort_if($user === null, 401);

        return $user;
    }

    public static function id(): int
    {
        return self::current()->id;
    }

    public static function settings(): UserSetting
    {
        $user = self::current();

        return UserSetting::firstOrCreate(
            ['user_id' => $user->id],
            UserSetting::defaults($user->id),
        );
    }
}
