<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bài kiểm tra đầu vào: mỗi lượt làm một dòng, kèm cấp kết luận.
 * Giữ lịch sử để thấy trình độ đi lên theo thời gian (B6: không có kỳ thi,
 * trình độ hiện tại suy ra từ bài đánh giá này).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('placement_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            $table->foreignId('level_id')->nullable()->constrained('levels')->nullOnDelete();
            $table->unsignedSmallInteger('correct');
            $table->unsignedSmallInteger('total');
            // Đúng/sai theo từng cấp: [{ levelId, code, correct, total }]
            $table->json('by_level');
            $table->boolean('skipped')->default(false);
            $table->timestamp('finished_at');
            $table->timestamps();

            $table->index(['user_id', 'language', 'finished_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('placement_attempts');
    }
};
