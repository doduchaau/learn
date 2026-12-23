<?php

namespace Modules\Review\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
use Modules\Core\Services\Learner;
use Modules\Review\Services\GapCheck;
use Modules\Review\Services\LevelPath;

class GapCheckController extends Controller
{
    public function show(string $lang): Response
    {
        $check = new GapCheck(Learner::settings(), $lang);

        return Inertia::render('Review/GapCheck', [
            'title' => 'Dò từ cấp dưới',
            'questions' => $check->questions()->map(fn (Exercise $e) => $e->toPayload())->values(),
            'remaining' => $check->remaining(),
            'result' => session('gapResult'),
        ]);
    }

    public function grade(Request $request, string $lang): RedirectResponse
    {
        $answers = $request->validate([
            'answers' => ['required', 'array', 'min:1', 'max:'.GapCheck::PER_ROUND],
            'answers.*' => ['nullable', 'integer', 'min:0', 'max:9'],
        ])['answers'];

        $result = (new GapCheck(Learner::settings(), $lang))
            ->grade(array_map(fn ($choice) => $choice === null ? null : (int) $choice, $answers));
        (new LevelPath(Learner::settings(), $lang))->tryLevelUp();

        return back()->with('gapResult', [
            'total' => $result['total'],
            'missed' => $result['missed']->map(fn (Word $w) => $w->toPayload())->values()->all(),
        ]);
    }
}
