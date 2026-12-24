<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Lời giải từng câu TOEIC, và lượt làm bài ngắn bốc ngẫu nhiên từ các đề. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('toeic_lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mock_exam_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('no');
            // { topic, translation, structure, why, wrong, others, vocab: [{ word, meaning }], passage }
            $table->json('body');
            $table->timestamps();

            $table->unique(['mock_exam_id', 'no']);
        });

        Schema::create('quiz_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            // Cùng hình dạng với mock_attempts.content, mỗi nhóm kèm đề gốc.
            $table->json('content');
            // ["<mock_exam_id>:<số câu>"], để lượt sau ưu tiên câu chưa gặp.
            $table->json('question_keys');
            $table->json('answers');
            $table->unsignedSmallInteger('correct')->nullable();
            $table->unsignedSmallInteger('total');
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'language', 'finished_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_attempts');
        Schema::dropIfExists('toeic_lessons');
    }
};
