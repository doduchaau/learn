<?php

use App\Http\Middleware\SetLearningLanguage;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Support\Facades\Route;

// Vào thẳng gốc thì đẩy sang ngôn ngữ mặc định; mỗi module tự khai báo trang của mình.
Route::get('/', fn () => Redirect::to('/'.SetLearningLanguage::DEFAULT.'/today'));
