<?php

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Core\Services\Learner;

/**
 * Đăng nhập, đăng xuất, đổi mật khẩu.
 * Web riêng cho hai người nên không có đăng ký công khai: tài khoản tạo bằng
 * lệnh `php artisan hoc:nguoi-dung`.
 */
class AuthController extends Controller
{
    public function show(): Response|RedirectResponse
    {
        if (Auth::check()) {
            return redirect('/');
        }

        return Inertia::render('Core/Login', ['title' => 'Đăng nhập']);
    }

    public function login(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['boolean'],
        ]);

        if (! Auth::attempt(
            ['email' => $data['email'], 'password' => $data['password']],
            (bool) ($data['remember'] ?? false),
        )) {
            // Một thông báo chung cho cả hai trường hợp: không lộ email nào có thật.
            throw ValidationException::withMessages([
                'email' => 'Email hoặc mật khẩu không đúng.',
            ]);
        }

        $request->session()->regenerate();

        return redirect()->intended('/');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    public function changePassword(Request $request, string $lang): RedirectResponse
    {
        $data = $request->validate([
            'current' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = Learner::current();

        if (! Hash::check($data['current'], $user->password)) {
            throw ValidationException::withMessages(['current' => 'Mật khẩu hiện tại không đúng.']);
        }

        $user->update(['password' => Hash::make($data['password'])]);

        return back()->with('status', 'Đã đổi mật khẩu.');
    }
}
