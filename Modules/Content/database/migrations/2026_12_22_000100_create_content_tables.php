<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Nội dung dùng chung cho mọi người học: cấp, từ, câu, ngữ pháp, bài tập.
 * Tách hẳn khỏi tiến độ từng người để nhập lại dữ liệu mà không mất lịch ôn.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('levels', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2)->index();
            $table->string('code', 16);
            $table->string('label');
            $table->unsignedSmallInteger('order');
            $table->unsignedInteger('vocab_total')->default(0);
            $table->unsignedInteger('char_total')->nullable();
            $table->timestamps();

            $table->unique(['language', 'code']);
        });

        Schema::create('words', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2);
            $table->foreignId('level_id')->constrained('levels')->cascadeOnDelete();
            $table->string('term');
            // pinyin (zh) hoặc IPA (en)
            $table->string('reading');
            $table->string('meaning_vi');
            $table->string('meaning_en')->nullable();
            $table->string('topic')->nullable();
            // pinyin, phồn thể, bộ thủ, số nét (zh); từ loại, biến thể (en)
            $table->json('extra')->nullable();
            $table->string('source')->nullable();
            // null = nghĩa tiếng Việt dịch nháp, chưa ai duyệt
            $table->date('reviewed_at')->nullable();
            $table->timestamps();

            $table->index(['language', 'level_id']);
            $table->index('reviewed_at');
            $table->unique(['language', 'term']);
        });

        Schema::create('sentences', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2);
            $table->foreignId('level_id')->constrained('levels')->cascadeOnDelete();
            $table->text('text');
            $table->text('reading')->nullable();
            $table->text('translation_vi');
            $table->foreignId('word_id')->nullable()->constrained('words')->nullOnDelete();
            $table->string('audio_path')->nullable();
            $table->string('source')->nullable();
            $table->timestamps();

            $table->index(['language', 'level_id']);
        });

        Schema::create('grammar_points', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2);
            $table->foreignId('level_id')->constrained('levels')->cascadeOnDelete();
            $table->string('title');
            $table->text('explanation_vi');
            // [{ text, reading?, translationVi }]
            $table->json('examples');
            $table->timestamps();

            $table->index(['language', 'level_id']);
        });

        Schema::create('exercises', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2);
            $table->foreignId('level_id')->constrained('levels')->cascadeOnDelete();
            // multiple_choice, matching, fill_blank, sentence_order, dictation, reading, speaking
            $table->string('type', 32);
            // Toàn bộ đề bài; mỗi dạng một hình dạng riêng, khớp ExercisePayload bên React.
            $table->json('payload');
            $table->timestamps();

            $table->index(['language', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exercises');
        Schema::dropIfExists('grammar_points');
        Schema::dropIfExists('sentences');
        Schema::dropIfExists('words');
        Schema::dropIfExists('levels');
    }
};
