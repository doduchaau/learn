<?php

use Illuminate\Support\Facades\Route;
use Modules\Review\Http\Controllers\GapCheckController;
use Modules\Review\Http\Controllers\ReviewController;

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('review.')->group(function () {
    Route::get('review', [ReviewController::class, 'index'])->name('index');
    // Ôn từ khó, hoặc ôn theo chủ đề với ?topic=.
    Route::get('review/focus', [ReviewController::class, 'focus'])->name('focus');
    // Chấm một thẻ: React gửi kèm lịch kế tiếp do ts-fsrs tính.
    Route::post('review/{card}', [ReviewController::class, 'rate'])->name('rate');
    // Dò từ của các cấp dưới cấp được xếp.
    Route::get('gap-check', [GapCheckController::class, 'show'])->name('gap');
    Route::post('gap-check', [GapCheckController::class, 'grade'])->name('gap.grade');
});
