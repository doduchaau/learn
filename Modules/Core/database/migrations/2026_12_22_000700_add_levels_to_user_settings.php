<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Trình độ hiện tại của từng ngôn ngữ, do bài kiểm tra đầu vào đặt.
 * Đồng thời bỏ `exam_targets`: B6 chốt là không nhắm kỳ thi nào, nên không đếm ngược.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_settings', function (Blueprint $table) {
            // { "zh": 3, "en": 2 } — id của bảng levels.
            $table->json('level_ids')->nullable()->after('user_id');
            $table->dropColumn('exam_targets');
        });
    }

    public function down(): void
    {
        Schema::table('user_settings', function (Blueprint $table) {
            $table->dropColumn('level_ids');
            $table->json('exam_targets')->nullable();
        });
    }
};
