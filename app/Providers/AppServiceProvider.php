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
        // Chạy thật thì mọi liên kết và tài nguyên đều đi qua HTTPS.
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }
    }
}
