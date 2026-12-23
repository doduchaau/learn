<?php

use Illuminate\Support\Facades\Route;
use Modules\Stats\Http\Controllers\StatsController;

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('stats.')->group(function () {
    Route::get('stats', [StatsController::class, 'index'])->name('index');
});
