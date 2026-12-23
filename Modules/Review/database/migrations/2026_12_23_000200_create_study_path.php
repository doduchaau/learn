<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Lộ trình: chặng của từng từ, kết quả dò từ cấp dưới, bài cuối cấp và mốc lên cấp. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('word_checks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('word_id')->constrained('words')->cascadeOnDelete();
            // true: biết rồi, khỏi dạy. false: chưa biết, phải dạy dù thuộc cấp dưới.
            $table->boolean('known');
            $table->timestamps();
            $table->unique(['user_id', 'word_id']);
        });

        Schema::table('words', function (Blueprint $table) {
            // Chặng trong cấp, đánh số từ 1. Gán một lần rồi giữ, để duyệt nghĩa không làm đảo chặng.
            $table->unsignedSmallInteger('stage')->nullable();
        });

        Schema::table('exam_templates', function (Blueprint $table) {
            // Chỉ bài cuối cấp mới được tính khi xét lên cấp.
            $table->boolean('is_final')->default(false);
        });

        Schema::table('user_settings', function (Blueprint $table) {
            // Lần lên cấp gần nhất: {"zh": {"to": "HSK 2", "on": "2026-12-23"}}
            $table->json('level_ups')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('user_settings', fn (Blueprint $table) => $table->dropColumn('level_ups'));
        Schema::table('exam_templates', fn (Blueprint $table) => $table->dropColumn('is_final'));
        Schema::table('words', fn (Blueprint $table) => $table->dropColumn('stage'));
        Schema::dropIfExists('word_checks');
    }
};
