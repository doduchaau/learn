<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use App\Http\Middleware\SetLearningLanguage;
use Inertia\Middleware;
use Modules\Stats\Services\Progress;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $lang = $request->route('lang');

        return [
            ...parent::share($request),
            // Cả cây React đọc ngôn ngữ đang học từ đây.
            'lang' => in_array($lang, SetLearningLanguage::SUPPORTED, true)
                ? $lang
                : SetLearningLanguage::DEFAULT,
            // Chip đổi ngôn ngữ ở header hiện số thẻ đến hạn của cả hai bên.
            'dueCounts' => fn () => $request->user() ? Progress::dueCounts() : null,
            // Tên người đang đăng nhập, cho menu tài khoản ở header.
            'auth' => fn () => $request->user()
                ? ['name' => $request->user()->name, 'email' => $request->user()->email]
                : null,
            // Thông báo ngắn sau khi lưu (đổi mật khẩu, lưu cài đặt…).
            'status' => fn () => $request->session()->get('status'),
        ];
    }
}
