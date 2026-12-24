<?php

namespace Modules\Exam\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Core\Services\Learner;
use Modules\Exam\Models\MockAttempt;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Services\Blueprints;
use Modules\Exam\Services\HskBlueprint;
use Modules\Exam\Services\MockGrader;
use Modules\Exam\Services\MockPaper;
use Modules\Exam\Services\ToeicBlueprint;
use Modules\Exam\Services\ToeicRubric;
use Modules\Exam\Services\ToeicScorer;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Thi thử theo cấu trúc HSK (tiếng Trung) và TOEIC (tiếng Anh). Không tính lên cấp: việc đó vẫn do bài kiểm tra cuối cấp quyết định.
 * Giờ thi tính ở server, bài lưu dần, nên tải lại trang hay mất mạng vẫn làm tiếp được.
 */
class MockExamController extends Controller
{
    public function index(string $lang): Response
    {
        $attempts = MockAttempt::forUser(Learner::id(), $lang)->with('exam')->latest('id')->get();
        $attempts->each->finishIfOverdue();

        return Inertia::render('Exam/MockExams', [
            'title' => 'Thi thử',
            'structures' => $lang === 'zh'
                ? array_map(HskBlueprint::payload(...), HskBlueprint::levels())
                : array_map(ToeicBlueprint::payload(...), ToeicBlueprint::levels()),
            'pass' => ['total' => HskBlueprint::PASS_TOTAL, 'skill' => HskBlueprint::PASS_SKILL],
            'exams' => MockExam::language($lang)->orderBy('level_code')->orderBy('is_sample')->orderBy('id')
                ->get()->map(fn (MockExam $e) => $e->toPayload())->values(),
            'running' => $attempts->whereNull('finished_at')->pluck('mock_exam_id')->values(),
            'attempts' => $attempts->whereNotNull('finished_at')
                ->map(fn (MockAttempt $a) => $a->toPayload())->values(),
        ]);
    }

    /** Vào thi. Đang có lượt dở của đề này thì làm tiếp, không mở lượt mới. */
    public function start(string $lang, MockExam $mockExam): RedirectResponse
    {
        abort_unless($mockExam->language === $lang, 404);

        $attempt = MockAttempt::forUser(Learner::id(), $lang)->running()
            ->where('mock_exam_id', $mockExam->id)->latest('id')->first();
        $attempt?->finishIfOverdue();

        if ($attempt === null || $attempt->finished_at !== null) {
            $attempt = MockAttempt::create([
                'user_id' => Learner::id(),
                'mock_exam_id' => $mockExam->id,
                'language' => $lang,
                'content' => $mockExam->content,
                'answers' => [],
                'self_scores' => [],
                'started_at' => now(),
                'expires_at' => now()->addMinutes(
                    $mockExam->duration_min + (Blueprints::isToeic($mockExam->level_code) ? ToeicBlueprint::LEEWAY : 0),
                ),
            ]);
        }

        return redirect()->route('mock.run', ['lang' => $lang, 'mockAttempt' => $attempt->id]);
    }

    public function run(string $lang, MockAttempt $mockAttempt): Response|RedirectResponse
    {
        $this->own($lang, $mockAttempt);
        $mockAttempt->finishIfOverdue();

        if ($mockAttempt->finished_at !== null) {
            return $this->toReport($lang, $mockAttempt);
        }

        $toeic = Blueprints::isToeic($mockAttempt->exam->level_code);

        return Inertia::render($toeic ? 'Exam/ToeicRunner' : 'Exam/MockRunner', [
            'title' => 'Đang thi thử',
            ...($toeic ? ['recorded' => fn () => $mockAttempt->recorded()] : []),
            'attemptId' => $mockAttempt->id,
            'exam' => $mockAttempt->exam->toPayload(),
            'content' => fn () => MockPaper::forCandidate($mockAttempt->content),
            'answers' => fn () => (object) $mockAttempt->answers,
            'secondsLeft' => fn () => max(0, (int) now()->diffInSeconds($mockAttempt->expires_at)),
        ]);
    }

    /** Lưu ngầm trong lúc làm. */
    public function save(Request $request, string $lang, MockAttempt $mockAttempt): RedirectResponse
    {
        $this->own($lang, $mockAttempt);
        $mockAttempt->saveAnswers($this->answers($request));

        return redirect()->route('mock.run', ['lang' => $lang, 'mockAttempt' => $mockAttempt->id]);
    }

    public function submit(Request $request, string $lang, MockAttempt $mockAttempt): RedirectResponse
    {
        $this->own($lang, $mockAttempt);
        $mockAttempt->saveAnswers($this->answers($request));
        $mockAttempt->finish();

        return $this->toReport($lang, $mockAttempt);
    }

    public function report(string $lang, MockAttempt $mockAttempt): Response|RedirectResponse
    {
        $this->own($lang, $mockAttempt);
        if ($mockAttempt->finished_at === null) {
            return redirect()->route('mock.run', ['lang' => $lang, 'mockAttempt' => $mockAttempt->id]);
        }

        if (Blueprints::isToeic($mockAttempt->exam->level_code)) {
            return $this->toeicReport($mockAttempt);
        }

        return Inertia::render('Exam/MockReport', [
            'title' => 'Kết quả thi thử',
            'attempt' => $mockAttempt->toPayload(),
            'exam' => $mockAttempt->exam->toPayload(),
            'skills' => HskBlueprint::SKILLS,
            'pass' => ['total' => HskBlueprint::PASS_TOTAL, 'skill' => HskBlueprint::PASS_SKILL],
            'content' => $mockAttempt->content,
            'answers' => (object) $mockAttempt->answers,
            'selfScores' => (object) $mockAttempt->self_scores,
            'correct' => (object) $this->correct($mockAttempt),
        ]);
    }

    /** Người thi tự chấm bài viết theo bài mẫu. */
    public function selfGrade(Request $request, string $lang, MockAttempt $mockAttempt): RedirectResponse
    {
        $this->own($lang, $mockAttempt);
        abort_if($mockAttempt->finished_at === null, 409);

        if (Blueprints::isToeic($mockAttempt->exam->level_code)) {
            $mockAttempt->selfGrade($this->ratings($request, $mockAttempt));

            return $this->toReport($lang, $mockAttempt);
        }

        $scores = $request->validate([
            'scores' => ['required', 'array'],
            'scores.*' => ['required', 'integer', 'min:0', 'max:100'],
        ])['scores'];

        $allowed = [];
        foreach (MockPaper::items($mockAttempt->content) as $no => ['part' => $part]) {
            if (isset($scores[$no], $mockAttempt->answers[$no]) && MockGrader::isSelfGraded($part)) {
                $allowed[$no] = (int) $scores[$no];
            }
        }
        $mockAttempt->selfGrade($allowed);

        return $this->toReport($lang, $mockAttempt);
    }

    /** Tranh và âm thanh của đề TOEIC. Có bản quyền, nên phải đăng nhập mới lấy được. */
    public function media(string $lang, string $slug, string $file): BinaryFileResponse
    {
        $exam = MockExam::language($lang)->where('slug', $slug)->firstOrFail();
        $path = Blueprints::mediaFolder($exam->level_code, $exam->slug).'/'.basename($file);
        abort_unless(is_file($path), 404);

        return response()->file($path, ['Cache-Control' => 'private, max-age=86400']);
    }

    /** Nhận bản ghi âm của một câu nói. */
    public function storeRecording(Request $request, string $lang, MockAttempt $mockAttempt, int $no): HttpResponse
    {
        $this->own($lang, $mockAttempt);
        abort_unless($mockAttempt->isOpen(), 409);
        abort_unless($this->part($mockAttempt, $no)['kind'] === 'speech', 404);

        $request->validate(['audio' => ['required', 'file', 'max:5120', 'mimetypes:audio/webm,video/webm,audio/ogg,video/ogg,application/ogg,audio/mp4,video/mp4,audio/x-m4a']]);
        $path = $mockAttempt->recordingPath($no);
        $request->file('audio')->move(dirname($path), basename($path));

        return response()->noContent();
    }

    public function recording(string $lang, MockAttempt $mockAttempt, int $no): BinaryFileResponse
    {
        $this->own($lang, $mockAttempt);
        abort_unless(is_file($mockAttempt->recordingPath($no)), 404);

        return response()->file($mockAttempt->recordingPath($no), ['Cache-Control' => 'private, no-store']);
    }

    private function toeicReport(MockAttempt $attempt): Response
    {
        $arguments = [$attempt->content, $attempt->answers, $attempt->self_scores];

        return Inertia::render('Exam/ToeicReport', [
            'title' => 'Kết quả thi thử TOEIC',
            'attempt' => $attempt->toPayload(),
            'exam' => $attempt->exam->toPayload(),
            'skills' => ToeicBlueprint::SKILLS,
            'summary' => ToeicScorer::summary(...$arguments),
            'rubrics' => ToeicRubric::GUIDES,
            'content' => $attempt->content,
            'answers' => (object) $attempt->answers,
            'ratings' => (object) $attempt->self_scores,
            'correct' => (object) $this->correct($attempt),
            'lessons' => (object) $attempt->exam->lessons->pluck('body', 'no')->all(),
        ]);
    }

    /** @return array<int, list<int>> điểm tự chấm hợp lệ của những câu đã trả lời */
    private function ratings(Request $request, MockAttempt $attempt): array
    {
        $given = $request->validate([
            'scores' => ['required', 'array'],
            'scores.*' => ['required', 'array', 'min:1', 'max:2'],
            'scores.*.*' => ['required', 'integer', 'min:0', 'max:5'],
        ])['scores'];

        $ratings = [];
        foreach (MockPaper::items($attempt->content) as $no => ['part' => $part]) {
            if (! isset($given[$no], $attempt->answers[$no]) || ! MockGrader::isSelfGraded($part)) {
                continue;
            }
            $row = array_map(intval(...), array_values($given[$no]));
            abort_if(count($row) !== ToeicScorer::criteria($part) || max($row) > $part['scale'], 422);
            $ratings[$no] = $row;
        }

        return $ratings;
    }

    private function part(MockAttempt $attempt, int $no): array
    {
        foreach (MockPaper::items($attempt->content) as $number => ['part' => $part]) {
            if ($number === $no) {
                return $part;
            }
        }
        abort(404);
    }

    /** @return array<int, bool> câu máy chấm được: đúng hay sai */
    private function correct(MockAttempt $attempt): array
    {
        $correct = [];
        foreach (MockPaper::items($attempt->content) as $no => ['part' => $part, 'item' => $item]) {
            if (! MockGrader::isSelfGraded($part)) {
                $correct[$no] = MockGrader::ratio($part, $item, $attempt->answers[$no] ?? null, null) === 1.0;
            }
        }

        return $correct;
    }

    private function answers(Request $request): array
    {
        return $request->validate(['answers' => ['present', 'array', 'max:200']])['answers'];
    }

    private function own(string $lang, MockAttempt $attempt): void
    {
        abort_unless($attempt->language === $lang && $attempt->user_id === Learner::id(), 404);
    }

    private function toReport(string $lang, MockAttempt $attempt): RedirectResponse
    {
        return redirect()->route('mock.report', ['lang' => $lang, 'mockAttempt' => $attempt->id]);
    }
}
