<?php

use Illuminate\Support\Facades\Route;
use Modules\Core\Http\Controllers\AuthController;
use Modules\Core\Http\Controllers\CoreController;

Route::get('login', [AuthController::class, 'show'])->name('login');
// Chặn dò mật khẩu: 5 lần một phút cho mỗi IP.
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login')->name('login.store');
Route::post('logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('core.')->group(function () {
    Route::get('today', [CoreController::class, 'today'])->name('today');
    Route::get('roadmap', [CoreController::class, 'roadmap'])->name('roadmap');
    Route::get('settings', [CoreController::class, 'settings'])->name('settings');
    Route::patch('settings', [CoreController::class, 'saveSettings'])->name('settings.save');
    Route::get('placement', [CoreController::class, 'placement'])->name('placement');
    Route::post('placement', [CoreController::class, 'gradePlacement'])->name('placement.grade');
    Route::patch('placement/level', [CoreController::class, 'chooseLevel'])->name('placement.level');
    Route::get('sources', [CoreController::class, 'sources'])->name('sources');
    Route::patch('password', [AuthController::class, 'changePassword'])->name('password');
});
