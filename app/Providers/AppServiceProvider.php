<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Chạy thật thì mọi liên kết và tài nguyên đều đi qua HTTPS, trừ khi APP_URL ghi rõ http://
        // (máy ở nhà, chỉ vào từ mạng nội bộ hoặc VPN).
        if ($this->app->environment('production') && ! str_starts_with(config('app.url'), 'http://')) {
            URL::forceScheme('https');
        }
    }
}
