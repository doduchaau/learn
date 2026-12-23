<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Thẻ ôn và lịch sử chấm.
 * Mỗi từ sinh nhiều thẻ theo chiều hỏi, mỗi chiều có lịch FSRS riêng.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            $table->foreignId('word_id')->constrained('words')->cascadeOnDelete();
            // recognize: nhìn chữ đoán nghĩa · recall: nhìn nghĩa đoán chữ · listen: nghe đoán từ
            $table->string('direction', 16);
            $table->string('state', 16)->default('new');
            $table->float('stability')->default(0);
            $table->float('difficulty')->default(0);
            $table->timestamp('due_at')->index();
            $table->unsignedInteger('reps')->default(0);
            $table->unsignedInteger('lapses')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'word_id', 'direction']);
            $table->index(['user_id', 'language', 'due_at']);
        });

        Schema::create('review_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('card_id')->constrained('cards')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            $table->string('rating', 8);
            $table->unsignedInteger('duration_ms')->default(0);
            $table->timestamp('reviewed_at');
            $table->timestamps();

            $table->index(['user_id', 'language', 'reviewed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_logs');
        Schema::dropIfExists('cards');
    }
};
