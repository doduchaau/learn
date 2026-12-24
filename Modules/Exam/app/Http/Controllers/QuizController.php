<?php

namespace Modules\Exam\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Core\Services\Learner;
use Modules\Exam\Models\QuizAttempt;
use Modules\Exam\Services\MockPaper;
use Modules\Exam\Services\ToeicQuiz;

/** Bài ngắn bốc ngẫu nhiên từ các đề TOEIC, chấm xong giải từng câu. */
class QuizController extends Controller
{
    public function start(Request $request, string $lang, ToeicQuiz $quiz): RedirectResponse
    {
        abort_unless($lang === 'en', 404);

        $data = $request->validate([
            'parts' => ['required', 'array'],
            'parts.*' => ['string', Rule::in(array_column($quiz->parts(), 'key'))],
            'size' => ['required', 'integer', Rule::in(ToeicQuiz::SIZES)],
        ]);
        $attempt = $quiz->start(Learner::id(), $data['parts'], (int) $data['size']);
        abort_if($attempt === null, 404);

        return $this->toRun($lang, $attempt);
    }

    public function run(string $lang, QuizAttempt $quizAttempt): Response|RedirectResponse
    {
        $this->own($lang, $quizAttempt);
        if ($quizAttempt->finished_at !== null) {
            return $this->toReport($lang, $quizAttempt);
        }

        return Inertia::render('Exam/QuizRunner', [
            'title' => 'Bài luyện TOEIC',
            'attemptId' => $quizAttempt->id,
            'content' => fn () => MockPaper::forCandidate($quizAttempt->content),
            'answers' => fn () => (object) $quizAttempt->answers,
        ]);
    }

    /** Lưu ngầm trong lúc làm. */
    public function save(Request $request, string $lang, QuizAttempt $quizAttempt): RedirectResponse
    {
        $this->own($lang, $quizAttempt);
        $quizAttempt->saveAnswers($this->answers($request));

        return $this->toRun($lang, $quizAttempt);
    }

    public function submit(Request $request, string $lang, QuizAttempt $quizAttempt): RedirectResponse
    {
        $this->own($lang, $quizAttempt);
        $quizAttempt->saveAnswers($this->answers($request));
        $quizAttempt->finish();

        return $this->toReport($lang, $quizAttempt);
    }

    public function report(string $lang, QuizAttempt $quizAttempt): Response|RedirectResponse
    {
        $this->own($lang, $quizAttempt);
        if ($quizAttempt->finished_at === null) {
            return $this->toRun($lang, $quizAttempt);
        }

        return Inertia::render('Exam/QuizReport', [
            'title' => 'Kết quả bài luyện TOEIC',
            'attempt' => $quizAttempt->toPayload(),
            'content' => $quizAttempt->content,
            'answers' => (object) $quizAttempt->answers,
            'correct' => (object) $quizAttempt->marks(),
            'lessons' => (object) ToeicQuiz::lessons($quizAttempt),
        ]);
    }

    private function answers(Request $request): array
    {
        return $request->validate(['answers' => ['present', 'array', 'max:'.max(ToeicQuiz::SIZES)]])['answers'];
    }

    private function own(string $lang, QuizAttempt $attempt): void
    {
        abort_unless($attempt->language === $lang && $attempt->user_id === Learner::id(), 404);
    }

    private function toRun(string $lang, QuizAttempt $attempt): RedirectResponse
    {
        return redirect()->route('quiz.run', ['lang' => $lang, 'quizAttempt' => $attempt->id]);
    }

    private function toReport(string $lang, QuizAttempt $attempt): RedirectResponse
    {
        return redirect()->route('quiz.report', ['lang' => $lang, 'quizAttempt' => $attempt->id]);
    }
}
