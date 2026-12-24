<?php

namespace Modules\Exam\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Core\Services\Learner;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use Modules\Exam\Models\QuizAttempt;
use Modules\Exam\Services\ExamPaper;
use Modules\Exam\Services\ToeicQuiz;
use Modules\Review\Services\LevelPath;

/**
 * Bài đánh giá theo cấp, lượt làm và báo cáo điểm.
 * B6 chốt không nhắm kỳ thi nào, nên ở đây không còn đếm ngược ngày thi.
 */
class ExamController extends Controller
{
    public function index(string $lang, ToeicQuiz $quiz): Response
    {
        return Inertia::render('Exam/Exam', [
            'title' => 'Đánh giá',
            'templates' => ExamTemplate::language($lang)->orderBy('id')->get()
                ->map(fn (ExamTemplate $t) => $t->toPayload())->values(),
            'attempts' => ExamAttempt::forUser(Learner::id(), $lang)->with('template')
                ->orderByDesc('finished_at')->get()
                ->map(fn (ExamAttempt $a) => $a->toPayload())->values(),
            // Chỉ tiếng Anh có kho đề TOEIC để bốc.
            'quiz' => $lang === 'en' ? [
                'parts' => $quiz->parts(),
                'sizes' => ToeicQuiz::SIZES,
                'attempts' => QuizAttempt::forUser(Learner::id(), $lang)->latest('id')->limit(20)->get()
                    ->map(fn (QuizAttempt $a) => $a->toPayload())->values(),
            ] : null,
        ]);
    }

    public function run(string $lang, ExamTemplate $template): Response
    {
        abort_unless($template->language === $lang, 404);

        return Inertia::render('Exam/ExamRunner', [
            'title' => 'Làm bài đánh giá',
            'template' => $template->toPayload(),
            // Server dựng sẵn đề, chia câu theo đúng tỷ lệ các phần đã khai.
            'questions' => ExamPaper::payload($template),
        ]);
    }

    /** Nộp bài: chấm ở server, lưu lượt làm rồi mở báo cáo của chính lượt đó. */
    public function submit(Request $request, string $lang, ExamTemplate $template): RedirectResponse
    {
        abort_unless($template->language === $lang, 404);

        $data = $request->validate([
            'answers' => ['present', 'array'],
            'answers.*' => ['nullable', 'integer', 'min:0', 'max:9'],
        ]);

        $answers = collect($data['answers'])
            ->mapWithKeys(fn ($choice, $position) => [(int) $position => $choice === null ? null : (int) $choice])
            ->all();

        $attempt = ExamPaper::grade(Learner::current(), $template, $answers);

        $newLevel = (new LevelPath(Learner::settings(), $lang))->tryLevelUp();

        return redirect()->route('exam.report', ['lang' => $lang, 'attempt' => $attempt->id])
            ->with('levelUp', $newLevel?->label);
    }

    public function report(string $lang, ExamAttempt $attempt): Response
    {
        abort_unless($attempt->language === $lang && $attempt->user_id === Learner::id(), 404);

        return Inertia::render('Exam/ExamReport', [
            'title' => 'Báo cáo điểm',
            'attempt' => $attempt->load('template')->toPayload(),
            'levelUp' => session('levelUp'),
        ]);
    }
}
