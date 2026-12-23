<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Kho từ đủ sáu cấp: học từ hay gặp trước, câu ví dụ lấy từ nguồn mở, bài tập lên hàng chục nghìn. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('words', function (Blueprint $table) {
            // 1 = hay gặp nhất. Null = không có số liệu.
            $table->unsignedInteger('frequency_rank')->nullable();
            $table->index(['level_id', 'stage']);
        });

        Schema::table('sentences', function (Blueprint $table) {
            // "tatoeba:1277": nhập lại thì ghi đè đúng câu cũ. Câu tự soạn để trống.
            $table->string('key', 40)->nullable()->unique();
        });

        Schema::table('exercises', function (Blueprint $table) {
            $table->index(['language', 'type', 'level_id']);
        });
    }

    public function down(): void
    {
        Schema::table('exercises', fn (Blueprint $table) => $table->dropIndex(['language', 'type', 'level_id']));
        Schema::table('sentences', function (Blueprint $table) {
            $table->dropUnique(['key']);
            $table->dropColumn('key');
        });
        Schema::table('words', function (Blueprint $table) {
            $table->dropIndex(['level_id', 'stage']);
            $table->dropColumn('frequency_rank');
        });
    }
};
