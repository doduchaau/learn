<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Cấu trúc đề thử và lượt thi. Đề tự soạn, không sao chép đề có bản quyền. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exam_templates', function (Blueprint $table) {
            $table->id();
            $table->string('language', 2)->index();
            $table->string('name');
            $table->string('level_code', 16);
            // [{ key, label, questionCount, durationMin }]
            $table->json('sections');
            $table->unsignedSmallInteger('duration_min');
            $table->unsignedSmallInteger('pass_score');
            $table->unsignedSmallInteger('total_score');
            $table->timestamps();
        });

        Schema::create('exam_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('template_id')->constrained('exam_templates')->cascadeOnDelete();
            $table->string('language', 2);
            $table->unsignedSmallInteger('score');
            $table->unsignedSmallInteger('total_score');
            $table->boolean('passed');
            // [{ key, label, correct, total }]
            $table->json('by_section');
            $table->timestamp('finished_at');
            $table->timestamps();

            $table->index(['user_id', 'language', 'finished_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_attempts');
        Schema::dropIfExists('exam_templates');
    }
};
