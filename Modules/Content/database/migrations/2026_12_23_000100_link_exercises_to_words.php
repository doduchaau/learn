<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Bài tập sinh từ từ vựng và câu ví dụ; người học báo được nghĩa sai. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exercises', function (Blueprint $table) {
            // "mc:12", "fill:5"…: sinh lại thì ghi đè đúng bài cũ, sổ lỗi sai không mất liên kết.
            $table->string('key', 40)->nullable()->unique();
            // Từ mà bài này luyện, để chọn bài theo những từ người học đang học.
            $table->foreignId('word_id')->nullable()->constrained('words')->nullOnDelete();
        });

        Schema::table('sentences', function (Blueprint $table) {
            // Các cụm theo đúng thứ tự, dùng cho bài sắp xếp câu.
            $table->json('chunks')->nullable();
        });

        Schema::table('words', function (Blueprint $table) {
            $table->timestamp('reported_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('words', function (Blueprint $table) {
            $table->dropIndex(['reported_at']);
            $table->dropColumn('reported_at');
        });
        Schema::table('sentences', fn (Blueprint $table) => $table->dropColumn('chunks'));
        Schema::table('exercises', function (Blueprint $table) {
            $table->dropConstrainedForeignId('word_id');
            $table->dropUnique(['key']);
            $table->dropColumn('key');
        });
    }
};
