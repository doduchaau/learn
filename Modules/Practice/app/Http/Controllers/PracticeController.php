<?php

namespace Modules\Practice\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
use Modules\Core\Services\Learner;
use Modules\Practice\Models\Mistake;
use Modules\Practice\Services\ExerciseSet;
use Modules\Practice\Services\MistakeBook;

/** Bài tập và sổ lỗi sai. */
class PracticeController extends Controller
{
    public function index(string $lang): Response
    {
        $set = new ExerciseSet(Learner::settings(), $lang);

        return Inertia::render('Practice/Practice', [
            'title' => 'Bài tập',
            'exercises' => $set->forPractice()->map(fn (Exercise $e) => $e->toPayload())->values(),
            'typingWords' => $set->typingWords()->map(fn (Word $w) => $w->toPayload())->values(),
        ]);
    }

    public function mistakes(string $lang): Response
    {
        return Inertia::render('Practice/Mistakes', [
            'title' => 'Sổ lỗi sai',
            'mistakes' => Mistake::forUser(Learner::id(), $lang)->stillOpen()
                ->orderByDesc('last_wrong_at')->get()
                ->map(fn (Mistake $m) => $m->toPayload())->values(),
        ]);
    }

    /** Làm sai một câu bài tập: ghi vào sổ lỗi sai để hôm khác chữa lại. */
    public function wrong(Request $request, string $lang, Exercise $exercise): RedirectResponse
    {
        abort_unless($exercise->language === $lang, 404);

        $yourAnswer = $request->validate([
            'yourAnswer' => ['nullable', 'string', 'max:200'],
        ])['yourAnswer'] ?? null;

        MistakeBook::record(Learner::current(), $lang, $exercise, $yourAnswer);

        return back();
    }

    /**
     * Chữa một câu trong sổ lỗi sai.
     * Đúng thì cộng chuỗi (đủ 3 là ra khỏi sổ), sai thì về 0 và ghi lại ngày sai gần nhất.
     */
    public function recheck(Request $request, string $lang, Mistake $mistake): RedirectResponse
    {
        abort_unless($mistake->user_id === Learner::id() && $mistake->language === $lang, 404);

        $correct = $request->validate(['correct' => ['required', 'boolean']])['correct'];

        $mistake->update($correct
            ? ['correct_streak' => $mistake->correct_streak + 1]
            : ['correct_streak' => 0, 'last_wrong_at' => now()->toDateString()]);

        return back();
    }
}
