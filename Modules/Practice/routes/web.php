<?php

use Illuminate\Support\Facades\Route;
use Modules\Practice\Http\Controllers\PracticeController;

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('practice.')->group(function () {
    Route::get('practice', [PracticeController::class, 'index'])->name('index');
    Route::get('mistakes', [PracticeController::class, 'mistakes'])->name('mistakes');
    Route::patch('mistakes/{mistake}', [PracticeController::class, 'recheck'])->name('mistakes.recheck');
    // Làm sai một câu thì câu đó vào sổ lỗi sai.
    Route::post('practice/{exercise}/wrong', [PracticeController::class, 'wrong'])->name('wrong');
    Route::post('practice/words/{word}/wrong', [PracticeController::class, 'wrongWord'])->name('wrong-word');
});
