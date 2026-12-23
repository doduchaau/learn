<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Sổ lỗi sai: đúng 3 lần liên tiếp thì ra khỏi sổ. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mistakes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('language', 2);
            $table->foreignId('exercise_id')->nullable()->constrained('exercises')->nullOnDelete();
            $table->text('prompt');
            $table->text('your_answer');
            $table->text('correct_answer');
            $table->unsignedTinyInteger('correct_streak')->default(0);
            $table->date('last_wrong_at');
            $table->timestamps();

            $table->index(['user_id', 'language']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mistakes');
    }
};
