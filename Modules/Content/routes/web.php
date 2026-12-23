<?php

use Illuminate\Support\Facades\Route;
use Modules\Content\Http\Controllers\ContentController;

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('content.')->group(function () {
    Route::get('learn', [ContentController::class, 'learn'])->name('learn');
    Route::get('vocabulary', [ContentController::class, 'vocabulary'])->name('vocabulary');
    Route::get('grammar', [ContentController::class, 'grammar'])->name('grammar');
    Route::post('words/{word}/report', [ContentController::class, 'report'])->name('words.report');
    // Duyệt nghĩa đi qua Gate 'curate' (xem CoreServiceProvider).
    Route::middleware('can:curate')->group(function () {
        Route::get('curate', [ContentController::class, 'curate'])->name('curate');
        Route::post('curate/approve', [ContentController::class, 'approveMany'])->name('curate.approve-many');
        Route::patch('curate/{word}', [ContentController::class, 'approve'])->name('curate.approve');
    });
});
