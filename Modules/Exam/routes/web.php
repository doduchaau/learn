<?php

use Illuminate\Support\Facades\Route;
use Modules\Exam\Http\Controllers\ExamController;
use Modules\Exam\Http\Controllers\MockExamController;
use Modules\Exam\Http\Controllers\QuizController;

// Đặt trước các route exam/{template} để "quiz" không bị nuốt mất.
Route::middleware(['auth', 'lang'])->prefix('{lang}/exam/quiz')->name('quiz.')->controller(QuizController::class)->group(function () {
    Route::post('/', 'start')->name('start');
    Route::get('{quizAttempt}', 'run')->name('run')->whereNumber('quizAttempt');
    Route::patch('{quizAttempt}', 'save')->name('save')->whereNumber('quizAttempt');
    Route::post('{quizAttempt}', 'submit')->name('submit')->whereNumber('quizAttempt');
    Route::get('{quizAttempt}/report', 'report')->name('report')->whereNumber('quizAttempt');
});

Route::middleware(['auth', 'lang'])->prefix('{lang}')->name('exam.')->group(function () {
    Route::get('exam', [ExamController::class, 'index'])->name('index');
    // Đặt trước route {template} để "report" không bị nuốt mất.
    Route::get('exam/report/{attempt}', [ExamController::class, 'report'])->name('report');
    Route::get('exam/{template}', [ExamController::class, 'run'])->name('run');
    Route::post('exam/{template}', [ExamController::class, 'submit'])->name('submit');
});

Route::middleware(['auth', 'lang'])->prefix('{lang}/mock')->name('mock.')->controller(MockExamController::class)->group(function () {
    Route::get('/', 'index')->name('index');
    Route::get('media/{slug}/{file}', 'media')->name('media');
    Route::post('{mockExam}/start', 'start')->name('start')->whereNumber('mockExam');
    Route::get('attempts/{mockAttempt}', 'run')->name('run');
    Route::patch('attempts/{mockAttempt}', 'save')->name('save');
    Route::post('attempts/{mockAttempt}', 'submit')->name('submit');
    Route::get('attempts/{mockAttempt}/report', 'report')->name('report');
    Route::patch('attempts/{mockAttempt}/self-score', 'selfGrade')->name('self-grade');
    Route::post('attempts/{mockAttempt}/recordings/{no}', 'storeRecording')->name('recording.store')->whereNumber('no');
    Route::get('attempts/{mockAttempt}/recordings/{no}', 'recording')->name('recording')->whereNumber('no');
});
