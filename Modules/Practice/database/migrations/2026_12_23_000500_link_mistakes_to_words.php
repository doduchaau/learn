<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Bài gõ đáp án và bài viết chữ dựng thẳng từ từ vựng, không có `exercise_id`. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mistakes', function (Blueprint $table) {
            $table->foreignId('word_id')->nullable()->after('exercise_id')->constrained('words')->nullOnDelete();
            // typing hoặc writing; null là lỗi của một bài trong bảng exercises
            $table->string('kind', 16)->nullable()->after('word_id');
        });
    }

    public function down(): void
    {
        Schema::table('mistakes', function (Blueprint $table) {
            $table->dropConstrainedForeignId('word_id');
            $table->dropColumn('kind');
        });
    }
};
