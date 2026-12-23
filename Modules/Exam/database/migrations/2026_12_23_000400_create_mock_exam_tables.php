<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Thi thử theo cấu trúc HSK 3.0: đề nhập từ file, và lượt thi lưu dần trong lúc làm. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mock_exams', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2)->index();
            $table->string('level_code', 16);
            // Tên ngắn trong file đề; nhập lại cùng slug là ghi đè.
            $table->string('slug', 80)->unique();
            $table->string('title');
            $table->string('source')->nullable();
            // Đề mẫu rút gọn: đủ dạng bài nhưng thiếu số câu so với đề thật.
            $table->boolean('is_sample')->default(false);
            $table->unsignedSmallInteger('duration_min');
            $table->unsignedSmallInteger('question_count');
            // { audio, parts: [{ key, skill, label, kind, points, groups: [{ …, items }] }] }
            $table->json('content');
            $table->timestamps();
        });

        Schema::create('mock_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('mock_exam_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            // Chép lại đề lúc bắt đầu: sửa đề về sau không làm sai báo cáo của lượt cũ.
            $table->json('content');
            // số câu => thứ tự đáp án đã chọn, hoặc bài viết
            $table->json('answers');
            // số câu => phần trăm tự chấm, cho câu viết không chấm máy được
            $table->json('self_scores');
            // { listening, reading, writing }, mỗi kỹ năng thang 100
            $table->json('scores')->nullable();
            $table->unsignedSmallInteger('total')->nullable();
            // Null khi còn bài viết chưa tự chấm.
            $table->boolean('passed')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'language', 'finished_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mock_attempts');
        Schema::dropIfExists('mock_exams');
    }
};
