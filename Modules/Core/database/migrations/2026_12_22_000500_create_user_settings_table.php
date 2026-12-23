<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Cài đặt từng người. Giới hạn thẻ đặt riêng cho mỗi ngôn ngữ nên để dạng JSON. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->json('new_per_day');
            $table->json('review_cap');
            $table->unsignedTinyInteger('mastery_threshold')->default(80);
            $table->unsignedTinyInteger('exam_threshold')->default(70);
            $table->boolean('tts_enabled')->default(true);
            $table->boolean('show_pinyin_first')->default(false);
            $table->string('theme', 8)->default('system');
            // Ngày thi nhắm tới, để đếm ngược: { "zh": {"name": "HSK 2", "date": "2027-03-01"} }
            $table->json('exam_targets')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_settings');
    }
};
